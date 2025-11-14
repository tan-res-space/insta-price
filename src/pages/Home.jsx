
import React, { useState, useEffect, useCallback } from 'react';
import { InvokeLLM, UploadFile, ExtractDataFromUploadedFile, GenerateImage } from '@/api/integrations';
import { ItemTranslation } from '@/api/entities';
import { UserItem } from '@/api/entities';
import { FarmerPrice } from '@/api/entities';
import { User } from '@/api/entities';
import { PriceCache } from '@/api/entities';
import SearchBar from '@/components/price_checker/SearchBar';
import ResultsDisplay from '@/components/price_checker/ResultsDisplay';
import NoteUploadSection from '@/components/price_checker/NoteUploadSection';
import FarmerUploadSection from '@/components/price_checker/FarmerUploadSection';
import UploadTypeSelector from '@/components/price_checker/UploadTypeSelector';
import NoteItemsList from '@/components/price_checker/NoteItemsList';
import ManualItemEntry from '@/components/price_checker/ManualItemEntry';
import FarmerAwarenessSection from '@/components/awareness/FarmerAwarenessSection';
import MissionCard from '@/components/awareness/MissionCard';
import QuickAccessItems from '@/components/home/QuickAccessItems';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Terminal, Shield, RefreshCw, ShoppingBag, Leaf, HandHeart } from "lucide-react";
import MyItemsPreview from '@/components/home/MyItemsPreview';

export default function HomePage() {
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [language, setLanguage] = useState('en'); // Changed default language to 'en'
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const [uploadType, setUploadType] = useState(''); // 'shopping_list' or 'farmer_prices'
  const [noteItems, setNoteItems] = useState([]);
  const [selectedNoteItemIndex, setSelectedNoteItemIndex] = useState(null);
  const [isProcessingNote, setIsProcessingNote] = useState(false);
  const [listSelection, setListSelection] = useState({});
  const [listView, setListView] = useState('all');
  const [itemImageUrl, setItemImageUrl] = useState('');
  const [allItems, setAllItems] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const CACHE_VALIDITY_HOURS = 6; // Refresh cache every 6 hours

  const generateItemId = () => {
    return `ITEM_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  };

  // Helper function to get primary name from new synonyms structure
  const getPrimaryName = (synonyms) => {
    if (!synonyms || !Array.isArray(synonyms) || synonyms.length === 0) return '';
    
    // First try to get English name
    const enEntry = synonyms.find(entry => entry.en && Array.isArray(entry.en) && entry.en.length > 0);
    if (enEntry) {
      return enEntry.en[0];
    }
    
    // Otherwise get first synonym from first language entry
    // Assumes synonyms[0] is an object like {"langCode": ["syn1", "syn2"]}
    const firstLangKey = Object.keys(synonyms[0])[0];
    if (firstLangKey && synonyms[0][firstLangKey] && Array.isArray(synonyms[0][firstLangKey]) && synonyms[0][firstLangKey].length > 0) {
        return synonyms[0][firstLangKey][0];
    }
    return '';
  };

  // Helper function to get all synonyms as flat array for searching
  const getAllSynonyms = (synonyms) => {
    if (!synonyms || !Array.isArray(synonyms)) return [];
    
    const allSynonymsFlat = [];
    synonyms.forEach(langEntry => {
      Object.values(langEntry).forEach(synonymList => {
        if (Array.isArray(synonymList)) {
          allSynonymsFlat.push(...synonymList);
        } else if (typeof synonymList === 'string') {
          allSynonymsFlat.push(synonymList);
        }
      });
    });
    return allSynonymsFlat;
  };

  useEffect(() => {
    // Pre-load all items for faster searching
    ItemTranslation.list().then(items => setAllItems(items)).catch(e => console.error("Failed to pre-load items", e));
    
    // Check if user is admin and get user's preferred language
    User.me().then(user => {
      setCurrentUser(user);
      setIsAdmin(user.role === 'admin');
      if (user.language) { // Check if user has a language preference
        setLanguage(user.language); // Set the language state from user data
      }
    }).catch(e => {
      console.log("User not authenticated or error fetching user info", e);
      setIsAdmin(false);
    });
  }, []);

  const checkCacheValidity = useCallback((lastRefreshed) => {
    if (!lastRefreshed) return false;
    const cacheAge = Date.now() - new Date(lastRefreshed).getTime();
    const maxAge = CACHE_VALIDITY_HOURS * 60 * 60 * 1000;
    return cacheAge < maxAge;
  }, [CACHE_VALIDITY_HOURS]); // CACHE_VALIDITY_HOURS is a constant, so this dependency is stable.

  const getCachedPrices = useCallback(async (itemTranslationId, searchLocation) => {
    try {
      const caches = await PriceCache.filter({
        item_translation_id: itemTranslationId,
        location: searchLocation
      });

      if (caches.length > 0) {
        const cache = caches[0];
        if (checkCacheValidity(cache.last_refreshed)) {
          return cache.cached_prices;
        }
      }
      return null;
    } catch (e) {
      console.error("Failed to get cached prices:", e);
      return null;
    }
  }, [checkCacheValidity]); // Depends on the memoized checkCacheValidity

  const savePriceCache = useCallback(async (itemTranslationId, searchLocation, prices) => {
    try {
      const existingCaches = await PriceCache.filter({
        item_translation_id: itemTranslationId,
        location: searchLocation
      });

      const cacheData = {
        item_translation_id: itemTranslationId,
        location: searchLocation,
        cached_prices: prices,
        last_refreshed: new Date().toISOString()
      };

      if (existingCaches.length > 0) {
        await PriceCache.update(existingCaches[0].id, cacheData);
      } else {
        await PriceCache.create(cacheData);
      }
    } catch (e) {
      console.error("Failed to save price cache:", e);
    }
  }, []); // No dynamic dependencies

  const handleSearch = useCallback(async (searchData) => {
    if (!searchData.product) return;
    
    setQuery(searchData.product);
    setLocation(searchData.location);
    setIsLoading(true);
    setError(null);
    setResults([]);

    // Check if this item exists in ItemTranslation, if not create it
    let itemTranslation = allItems.find(item => {
      if (!item.synonyms || !Array.isArray(item.synonyms)) return false;
      return item.synonyms.some(langEntry => {
        return Object.values(langEntry).some(synonymList => {
          if (Array.isArray(synonymList)) {
            return synonymList.some(s => s.toLowerCase() === searchData.product.toLowerCase());
          } else if (typeof synonymList === 'string') {
            return synonymList.toLowerCase() === searchData.product.toLowerCase();
          }
          return false;
        });
      });
    });

    if (!itemTranslation) {
      try {
        const languagePrompt = language !== 'en' 
          ? ` Also provide synonyms in ${language} language.`
          : '';
        
        const prompt = `What are common English names for "${searchData.product}"?${languagePrompt} Provide a JSON object with a "synonyms" key, which is an array of objects. Each object should have a language code (Alpha-2, like "en", "hi", "bn") as the key and an array of synonyms in that language as the value. Example: [{"en": ["okra", "bhindi", "lady's fingers"]}, {"hi": ["भिण्डी"]}]`;
        
        const translationResponse = await InvokeLLM({ 
          prompt, 
          add_context_from_internet: true, 
          response_json_schema: { 
            type: "object", 
            properties: { 
              synonyms: { 
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: {
                    type: "array",
                    items: { type: "string" }
                  }
                }
              } 
            } 
          } 
        });

        if (translationResponse?.synonyms?.length > 0) {
          const synonyms = translationResponse.synonyms;
          const primaryName = getPrimaryName(synonyms);
          
          const imageResponse = await GenerateImage({ 
            prompt: `Professional, clean product photograph of ${primaryName}, on a white background` 
          });
          
          const newItemId = generateItemId();
          itemTranslation = await ItemTranslation.create({
            item_translation_id: newItemId,
            synonyms: synonyms,
            item_image_url: imageResponse?.url || '',
          });
          
          setAllItems(prev => [...prev, itemTranslation]);
          
          if (currentUser) {
            try {
              const existingUserItems = await UserItem.filter({
                item_translation_id: newItemId
              });
              
              if (existingUserItems.length === 0) {
                await UserItem.create({
                  item_translation_id: newItemId,
                  local_name: searchData.product,
                });
              }
            } catch (e) {
              console.error("Failed to add to user items:", e);
            }
          }
        }
      } catch (e) {
        console.error("Failed to create item translation:", e);
      }
    }

    if (itemTranslation?.item_image_url) {
      setItemImageUrl(itemTranslation.item_image_url);
    }

    // Try to get cached prices first
    if (itemTranslation && searchData.location) {
      const cachedPrices = await getCachedPrices(itemTranslation.item_translation_id, searchData.location);
      if (cachedPrices) {
        setResults(cachedPrices);
        setIsLoading(false);
        return;
      }
    }

    // If no cache, fetch fresh prices
    let prompt = `Find the current price of items like "${searchData.product}" on Blinkit, Zepto, and Swiggy Instamart in India.`;
    
    if (searchData.location) {
      prompt += ` Specifically look for prices in ${searchData.location} city.`;
    }
    
    prompt += ` Provide the exact product name found, its unit/quantity (e.g., '1 kg', '500g', '1L'), the price in INR, the store name, and a URL if possible. Make sure to include delivery availability for the specified location.`;

    const json_schema = {
      type: "object",
      properties: {
        products: {
          type: "array",
          items: {
            type: "object",
            properties: {
              product_name: { type: "string", description: "The full name of the product found." },
              price: { type: "number", description: "The price of the product in INR." },
              unit: { type: "string", description: "The unit or quantity of the product (e.g., '1 kg', '500g', '1L')." },
              store: { type: "string", enum: ["Blinkit", "Zepto", "Swiggy Instamart", "Other"], description: "The name of the store." },
              url: { type: "string", description: "A direct URL to the product page, if available." },
              currency: { type: "string", default: "INR" },
              location: { type: "string", description: "The city/location where this price is available." },
              availability: { type: "string", description: "Whether the product is available for delivery in the specified location." }
            },
            required: ["product_name", "store"] 
          }
        }
      },
      required: ["products"]
    };

    try {
      const response = await InvokeLLM({
        prompt: prompt,
        add_context_from_internet: true,
        response_json_schema: json_schema
      });
      
      if (response && response.products) {
        setResults(response.products);
        
        // Save to cache
        if (itemTranslation && searchData.location) {
          await savePriceCache(itemTranslation.item_translation_id, searchData.location, response.products);
        }
      } else {
        setResults([]);
      }

    } catch (e) {
      console.error(e);
      setError("An error occurred while fetching online prices. Please try again later.");
    } finally {
      setIsLoading(false);
    }
  }, [language, allItems, currentUser, getCachedPrices, savePriceCache]);

  const saveFarmerPrices = async (items, metadata) => {
    try {
      for (const item of items) {
        // Find or create ItemTranslation
        let itemTranslation = allItems.find(it => 
          it.synonyms && getAllSynonyms(it.synonyms).some(s => s.toLowerCase() === item.item_name.toLowerCase())
        );

        if (!itemTranslation) {
          // Create new ItemTranslation
          const synonyms = [{ en: [item.item_name] }];
          const newItemId = generateItemId();
          // Generate image on creation
          const imageResponse = await GenerateImage({ prompt: `Professional, clean product photograph of ${item.item_name}, on a white background` });
          
          itemTranslation = await ItemTranslation.create({
            item_translation_id: newItemId,
            synonyms: synonyms,
            item_image_url: imageResponse?.url || '',
          });

          setAllItems(prev => [...prev, itemTranslation]);
        }

        // Save farmer price
        await FarmerPrice.create({
          item_translation_id: itemTranslation.item_translation_id,
          item_name: item.item_name,
          price: item.price,
          unit: item.unit || '',
          location: location,
          farm_name: metadata.farmName || '',
          contact_info: metadata.contactInfo || '',
          availability: 'in_stock'
        });
      }

      setError(null);
      alert(`Successfully uploaded ${items.length} produce prices!`);
    } catch (e) {
      console.error('Failed to save farmer prices:', e);
      setError('Failed to save farmer prices. Please try again.');
    }
  };

  const handleNoteUpload = async (file, metadata = {}) => {
    setIsProcessingNote(true);
    setError(null);
    setNoteItems([]);
    setResults([]);
    setQuery('');
    setListSelection({});
    setItemImageUrl('');

    try {
      console.log("Starting file upload...");
      const { file_url } = await UploadFile({ file });
      console.log("File uploaded successfully:", file_url);

      let extractionPrompt = '';
      let extractionSchema = {};

      if (uploadType === 'farmer_prices') {
        extractionPrompt = language
          ? `The user is a farmer from ${location}, so the handwritten notes might be in ${language}. Extract the produce items with their prices.`
          : `Extract the produce items with their prices from the farmer's handwritten price list.`;
        
        extractionSchema = {
          type: "object",
          properties: {
            items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  item_name: { type: "string", description: "The name of the produce item as written." },
                  english_recommendation: { type: "string", description: "If the item name is in a local language (Bengali, Hindi, etc.), provide the English translation. If already in English, repeat the same name." },
                  price: { type: "number", description: "The selling price of the item." },
                  unit: { type: "string", description: "The quantity or unit of the item (e.g., '1 kg', '500g', 'per piece')." }
                },
                required: ["item_name", "english_recommendation", "price"]
              }
            }
          },
          required: ["items"]
        };
      } else {
        // Shopping list logic
        extractionPrompt = language
          ? `The user is from ${location}, so the handwritten notes might be in ${language}. Extract all grocery items from this handwritten shopping list. For each item, identify the item name and any quantity/unit mentioned. If prices are written, extract them too.`
          : `Extract all grocery items from this handwritten shopping list. For each item, identify the item name and any quantity/unit mentioned. If prices are written, extract them too.`;
        
        extractionSchema = {
          type: "object",
          properties: {
            items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  item_name: { type: "string", description: "The name of the grocery item as written." },
                  english_recommendation: { type: "string", description: "If the item name is in a local language (Bengali, Hindi, etc.), provide the English translation. If already in English, repeat the same name." },
                  price: { type: "number", description: "The price of the item if mentioned." },
                  unit: { type: "string", description: "The quantity or unit of the item (e.g., '1 kg', '500g', '1L')." }
                },
                required: ["item_name", "english_recommendation"] // Price and unit are now optional
              }
            }
          },
          required: ["items"]
        };
      }

      console.log("Starting data extraction with prompt:", extractionPrompt);
      const result = await ExtractDataFromUploadedFile({
        file_url: file_url,
        json_schema: extractionSchema
      });

      console.log("Extraction result:", result);

      if (result.status === "success" && result.output && result.output.items) {
        console.log("Successfully extracted items:", result.output.items);
        const processedItems = result.output.items.map(item => ({
          ...item, 
          original_name: item.item_name,
          item_name: item.english_recommendation || item.item_name,
          item_translation_id: null,
          upload_type: uploadType,
          metadata: metadata,
          price: item.price || 0 // Default to 0 if no price extracted
        }));
        
        setNoteItems(processedItems);
        
        if (uploadType === 'farmer_prices') {
          // Auto-save farmer prices
          await saveFarmerPrices(processedItems, metadata);
          // After saving farmer prices, clear the list as there's no price comparison for them
          setNoteItems([]); 
          setUploadType(''); // Reset upload type to allow new action
        } else if (processedItems.length > 0) {
          handleItemSelect(0);
        }
      } else {
        console.error("Extraction failed or no items found:", result);
        throw new Error(`Could not read items from the note. ${result.details || 'Please ensure the image is clear and contains a list of items.'}`);
      }
    } catch (e) {
      console.error("Upload/extraction error:", e);
      if (e.message && (e.message.includes('DatabaseTimeout') || e.message.includes('too_many_connections'))) {
        setError("File upload service is temporarily unavailable. Please try the manual entry option below or try uploading again later.");
      } else if (e.message && e.message.includes('Could not read items')) {
        setError(e.message);
      } else {
        setError(`Failed to process the uploaded note: ${e.message || 'Unknown error'}. Please try the manual entry option below.`);
      }
    } finally {
      setIsProcessingNote(false);
    }
  };

  const handleManualItems = (items) => {
    // This function is primarily for shopping list items
    setNoteItems(items.map(item => ({...item, original_name: item.item_name, item_translation_id: null, upload_type: 'shopping_list'})));
    setError(null);
    setListSelection({});
    setItemImageUrl('');
    if (items.length > 0) {
      handleItemSelect(0);
    }
  };

  const handleItemSelect = async (index) => {
    const selectedItem = noteItems[index];
    if (!selectedItem || selectedItem.upload_type === 'farmer_prices') {
        setSelectedNoteItemIndex(null); // Deselect if it's a farmer item (no search for it)
        setItemImageUrl(''); // Clear image
        setResults([]); // Clear results
        return; 
    }

    setSelectedNoteItemIndex(index);
    setItemImageUrl('');
    
    let itemTranslation;
    if (selectedItem.item_translation_id) {
        itemTranslation = allItems.find(it => it.item_translation_id === selectedItem.item_translation_id);
    }

    if (!itemTranslation) {
        const userItems = await UserItem.filter({ local_name: selectedItem.original_name });
        if (userItems.length > 0) {
            itemTranslation = allItems.find(it => it.item_translation_id === userItems[0].item_translation_id);
        }
    }

    if (!itemTranslation) {
        try {
            // Conditionally add user's local language to the prompt
            const languagePrompt = language !== 'en' 
                ? ` The user's local language is ${language}, so include synonyms in that language as well.`
                : '';
            
            const prompt = `What are common English names for "${selectedItem.english_recommendation || selectedItem.original_name}"?${languagePrompt} Provide a JSON object with a "synonyms" key, which is an array of objects. Each object should have a language code (Alpha-2, like "en", "hi", "bn") as the key and an array of synonyms in that language as the value. Example: [{"en": ["okra", "bhindi", "lady's fingers"]}, {"hi": ["भिण्डी"]}, {"bn": ["ঢেঁড়স"]}]`;
            
            const translationResponse = await InvokeLLM({ 
                prompt, 
                add_context_from_internet: true, 
                response_json_schema: { 
                    type: "object", 
                    properties: { 
                        synonyms: { 
                            type: "array",
                            items: {
                                type: "object",
                                additionalProperties: { // Allows dynamic language keys
                                    type: "array",
                                    items: { type: "string" }
                                }
                            }
                        } 
                    } 
                } 
            });

            if (translationResponse?.synonyms?.length > 0) {
                const synonyms = translationResponse.synonyms;
                const primaryName = getPrimaryName(synonyms);

                const existingTranslation = allItems.find(it => {
                    // Check if any existing item has a synonym that matches the primaryName
                    const allSyns = getAllSynonyms(it.synonyms);
                    return allSyns.some(s => s.toLowerCase() === primaryName.toLowerCase());
                });

                if (existingTranslation) {
                    itemTranslation = existingTranslation;
                } else {
                    const newItemId = generateItemId();
                    const imageResponse = await GenerateImage({ prompt: `Professional, clean product photograph of ${primaryName}, on a white background` });
                    const newItemTranslation = await ItemTranslation.create({
                        item_translation_id: newItemId,
                        synonyms: synonyms,
                        item_image_url: imageResponse?.url || '',
                    });
                    
                    setAllItems(prev => [...prev, newItemTranslation]);
                    itemTranslation = newItemTranslation;
                }
                
                if (itemTranslation) {
                  await UserItem.create({
                    item_translation_id: itemTranslation.item_translation_id,
                    local_name: selectedItem.original_name,
                  });
                }
            }
        } catch (e) {
            console.error("Auto-translation/creation failed:", e);
        }
    }

    if (itemTranslation) {
        // Handle image display
        if (itemTranslation.item_image_url) {
            setItemImageUrl(itemTranslation.item_image_url);
        } else {
            // If item exists but is missing an image, generate and update it
            const primaryName = getPrimaryName(itemTranslation.synonyms);
            
            if (primaryName) {
                const imageResponse = await GenerateImage({ prompt: `Professional, clean product photograph of ${primaryName}, on a white background` });
                if (imageResponse?.url) {
                    await ItemTranslation.update(itemTranslation.item_translation_id, { item_image_url: imageResponse.url });
                    setItemImageUrl(imageResponse.url);
                    // Update local cache
                    setAllItems(prev => prev.map(it => it.item_translation_id === itemTranslation.item_translation_id ? {...it, item_image_url: imageResponse.url} : it));
                }
            }
        }

        const newNoteItems = [...noteItems];
        const primarySynonym = getPrimaryName(itemTranslation.synonyms);
        
        newNoteItems[index] = { ...newNoteItems[index], item_name: primarySynonym, item_translation_id: itemTranslation.item_translation_id };
        setNoteItems(newNoteItems);
        
        const allSynonymsConcatenated = getAllSynonyms(itemTranslation.synonyms).join(' or ');
        
        const searchTerm = selectedItem.unit 
            ? getAllSynonyms(itemTranslation.synonyms).map(s => `${s} ${selectedItem.unit}`).join(' or ')
            : allSynonymsConcatenated;

        handleSearch({ product: searchTerm, location: location });
    } else {
        handleSearch({ product: selectedItem.item_name, location: location });
    }
  };

  const handleSaveCorrection = async (index, updatedItem) => {
    try {
        const newNoteItems = [...noteItems];
        const itemToUpdate = newNoteItems[index];
        if (!itemToUpdate || !itemToUpdate.item_translation_id) {
            console.error("Cannot save correction, item_translation_id is missing.");
            setError("Could not save correction, item link is missing.");
            return;
        }

        const displayName = getPrimaryName(updatedItem.synonyms);

        newNoteItems[index] = {
            ...itemToUpdate,
            item_name: displayName,
            unit: updatedItem.unit,
            price: updatedItem.price
        };
        setNoteItems(newNoteItems);

        if (updatedItem.synonyms?.length > 0) {
            const existingTranslations = await ItemTranslation.filter({item_translation_id: itemToUpdate.item_translation_id});

            if (existingTranslations.length > 0) {
              const existingTranslation = existingTranslations[0];
              const currentPrimary = getPrimaryName(existingTranslation.synonyms);
              const newPrimary = getPrimaryName(updatedItem.synonyms);

              const updateData = { synonyms: updatedItem.synonyms };
              
              if (currentPrimary !== newPrimary || !existingTranslation.item_image_url) {
                  const imageResponse = await GenerateImage({ prompt: `Professional, clean product photograph of ${newPrimary}, on a white background` });
                  updateData.item_image_url = imageResponse?.url || existingTranslation.item_image_url;
              }
              
              await ItemTranslation.update(itemToUpdate.item_translation_id, updateData);
            }
        }

        if (selectedNoteItemIndex === index) {
            handleItemSelect(index);
        }
    } catch (e) {
        console.error("Failed to save corrections:", e);
        setError("Could not save the corrections. Please try again.");
    }
  };

  const handleListSelectionToggle = (index) => {
    setListSelection(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const handleSaveSelectedItems = async () => {
    try {
      const selectedItems = noteItems.filter((_, index) => listSelection[index]);
      
      if (selectedItems.length === 0) {
        setError("Please select at least one item to save.");
        return;
      }

      let savedCount = 0;
      let errors = 0;

      for (const item of selectedItems) {
        try {
          let itemTranslationId = item.item_translation_id;
          
          // If item doesn't have a translation ID, create one
          if (!itemTranslationId) {
            // First check if a UserItem already exists for this local name
            const existingUserItems = await UserItem.filter({ local_name: item.original_name });
            if (existingUserItems.length > 0) {
              // Item already exists in user's list, skip to next
              continue;
            }

            // Look for existing ItemTranslation based on synonyms
            let itemTranslation = allItems.find(it => {
              const allSyns = getAllSynonyms(it.synonyms);
              return allSyns.some(s => s.toLowerCase() === (item.item_name || item.original_name).toLowerCase());
            });

            if (!itemTranslation) {
              // Create new ItemTranslation with English as primary
              const synonyms = [{ en: [item.item_name || item.original_name] }];
              const newItemId = generateItemId();
              
              itemTranslation = await ItemTranslation.create({
                item_translation_id: newItemId,
                synonyms: synonyms,
                item_image_url: '', // Outline specifically sets this to empty
              });
              
              // Add to local cache
              setAllItems(prev => [...prev, itemTranslation]);
            }
            
            itemTranslationId = itemTranslation.item_translation_id;
            
            // Update the item in noteItems with the new translation ID
            setNoteItems(prev => prev.map((noteItem, idx) => {
              if (listSelection[idx] && noteItem.original_name === item.original_name) {
                return { ...noteItem, item_translation_id: itemTranslationId };
              }
              return noteItem;
            }));
          }
          
          // Now save to UserItem
          if (itemTranslationId) {
            // Check if already exists to avoid duplicates
            const existing = await UserItem.filter({ 
              item_translation_id: itemTranslationId,
              local_name: item.original_name 
            });
            
            if (existing.length === 0) {
              await UserItem.create({
                item_translation_id: itemTranslationId,
                local_name: item.original_name,
              });
              savedCount++;
            }
          }
        } catch (itemError) {
          console.error(`Failed to save item "${item.original_name}":`, itemError);
          errors++;
        }
      }
      
      if (savedCount > 0) {
        setError(null);
        const successMessage = `Successfully saved ${savedCount} item${savedCount > 1 ? 's' : ''} to your list!`;
        alert(successMessage);
      } else if (errors > 0) {
        setError(`Failed to save ${errors} item(s). Please try again.`);
      } else {
        setError("All selected items were already in your list.");
      }
    } catch (e) {
      console.error("Failed to save selected items:", e);
      setError("Failed to save items. Please try again.");
    }
  };

  const getLocalPriceForSelectedItem = () => {
    if (selectedNoteItemIndex !== null && noteItems[selectedNoteItemIndex]) {
      return noteItems[selectedNoteItemIndex].price;
    }
    return null;
  };

  const itemsWithOriginalIndex = noteItems
    .map((item, index) => ({ ...item, originalIndex: index }))
    .filter(item => listView === 'all' || listSelection[item.originalIndex]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const itemTranslationId = urlParams.get('item_translation_id');
      
      if (itemTranslationId) {
        setIsLoading(true);
        ItemTranslation.filter({ item_translation_id: itemTranslationId }).then(async items => {
          if (items.length > 0) {
            const item = items[0];
            const primaryProductName = getPrimaryName(item.synonyms);
            
            setQuery(primaryProductName);
            if (item.item_image_url) {
                setItemImageUrl(item.item_image_url);
            }

            handleSearch({ product: primaryProductName, location: '' }); 
            setError(null);
          } else {
            setError("No item found for the requested item.");
            setIsLoading(false);
          }
        }).catch(e => {
            console.error("Failed to load item:", e);
            setError("Failed to load item details. Please try again.");
            setIsLoading(false);
        });
      }
    }
  }, [handleSearch]);

  return (
    <div className="space-y-6">
      {/* Compact Awareness Message */}
      <FarmerAwarenessSection />

      {/* Main Actions Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Search Section */}
        <div className="lg:col-span-2 space-y-4">
          <SearchBar 
            onSearch={handleSearch} 
            isLoading={isLoading} 
            location={location} 
            setLocation={setLocation}
            setLanguage={setLanguage}
            hasUploadedItems={noteItems.length > 0}
            allItems={allItems}
          />

          {noteItems.length === 0 && !uploadType && (
            <>
              <QuickAccessItems onSearch={handleSearch} setLocation={setLocation} setIsLoading={setIsLoading} />
              <UploadTypeSelector onSelectType={setUploadType} selectedType={uploadType} isAdmin={isAdmin} />
            </>
          )}

          {noteItems.length === 0 && uploadType === 'shopping_list' && (
            <>
              <NoteUploadSection onUpload={handleNoteUpload} isProcessing={isProcessingNote} />

              {error && error.includes('temporarily unavailable') && (
                  <ManualItemEntry onItemsAdded={handleManualItems} />
              )}
            </>
          )}

          {noteItems.length === 0 && uploadType === 'farmer_prices' && isAdmin && (
            <FarmerUploadSection onUpload={handleNoteUpload} isProcessing={isProcessingNote} />
          )}

          {noteItems.length === 0 && uploadType === 'farmer_prices' && !isAdmin && (
            <Alert className="border-orange-200 bg-orange-50">
              <Shield className="h-4 w-4 text-orange-600" />
              <AlertTitle className="text-orange-800">Admin Access Required</AlertTitle>
              <AlertDescription className="text-orange-700">
                Only admin users can upload farmer prices to maintain data quality and accuracy.
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* My Items Preview */}
        <div className="lg:col-span-1">
          <MyItemsPreview />
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <Terminal className="h-4 w-4" />
          <AlertTitle>Oops! Something went wrong.</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {noteItems.length > 0 && (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-orange-500 to-red-500 text-white p-3 rounded-lg text-center">
            <p className="font-semibold text-sm">✨ Your handwritten list is ready! Click any item below to compare prices.</p>
          </div>
          
          <div className="flex justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-700">View:</span>
              <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
                <Button
                  variant={listView === 'all' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setListView('all')}
                  className="text-xs"
                >
                  All Items
                </Button>
                <Button
                  variant={listView === 'selected' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setListView('selected')}
                  className="text-xs"
                >
                  My List
                </Button>
              </div>
            </div>
            
            {Object.values(listSelection).some(selected => selected) && (
              <Button
                onClick={handleSaveSelectedItems}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                Save Selected Items ({Object.values(listSelection).filter(Boolean).length})
              </Button>
            )}
          </div>

          <NoteItemsList 
            items={itemsWithOriginalIndex}
            onSelectItem={handleItemSelect}
            selectedIndex={selectedNoteItemIndex}
            onSaveCorrection={handleSaveCorrection}
            listSelection={listSelection}
            onListSelectionToggle={handleListSelectionToggle}
            isAdmin={isAdmin}
            setItemImageUrl={setItemImageUrl}
          />
        </div>
      )}
      
      {query && (
        <ResultsDisplay 
          results={results} 
          isLoading={isLoading} 
          query={query} 
          location={location}
          initialLocalPrice={getLocalPriceForSelectedItem()}
          itemImageUrl={itemImageUrl}
        />
      )}
    </div>
  );
}
