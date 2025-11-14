
import React, { useState, useEffect } from 'react';
import { UserItem } from '@/api/entities';
import { ItemTranslation } from '@/api/entities';
import { User } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, Inbox, Frown, Upload } from 'lucide-react';
import ItemCard from '@/components/my_items/ItemCard';
import NoteUploadSection from '@/components/price_checker/NoteUploadSection';
import { UploadFile, ExtractDataFromUploadedFile, GenerateImage } from '@/api/integrations'; // Added GenerateImage

export default function MyItemsPage() {
  const [myItems, setMyItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showUploadSection, setShowUploadSection] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isProcessingNote, setIsProcessingNote] = useState(false);
  const [allItems, setAllItems] = useState([]);

  const fetchMyItems = async () => {
    setIsLoading(true);
    try {
      const currentUser = await User.me();
      setUser(currentUser);

      const translations = await ItemTranslation.list();
      setAllItems(translations);

      const userItems = await UserItem.list();
      if (userItems.length === 0) {
        setMyItems([]);
        setIsLoading(false);
        return;
      }

      const translationsMap = new Map(translations.map(t => [t.item_translation_id, t]));

      const combinedItems = userItems.map(userItem => {
        const translation = translationsMap.get(userItem.item_translation_id);
        return {
          ...userItem,
          translation: translation || null,
        };
      }).filter(item => item.translation);

      setMyItems(combinedItems);
    } catch (e) {
      setError("You need to be logged in to view your saved items.");
      console.error("Failed to fetch items or user:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMyItems();
  }, []);

  const generateItemId = () => {
    return `ITEM_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  };

  const handleNoteUpload = async (file) => {
    setIsProcessingNote(true);
    setError(null);

    try {
      const { file_url } = await UploadFile({ file });

      const extractionPrompt = user?.language && user.language !== 'en'
        ? `The user's local language is ${user.language}. Extract all grocery items from this handwritten shopping list. For each item, identify the item name and any quantity/unit mentioned.`
        : `Extract all grocery items from this handwritten shopping list. For each item, identify the item name and any quantity/unit mentioned.`;
      
      const extractionSchema = {
        type: "object",
        properties: {
          items: {
            type: "array",
            items: {
              type: "object",
              properties: {
                item_name: { type: "string", description: "The name of the grocery item as written." },
                english_recommendation: { type: "string", description: "If the item name is in a local language, provide the English translation. If already in English, repeat the same name." },
                unit: { type: "string", description: "The quantity or unit of the item (e.g., '1 kg', '500g', '1L')." }
              },
              required: ["item_name", "english_recommendation"]
            }
          }
        },
        required: ["items"]
      };

      const result = await ExtractDataFromUploadedFile({
        file_url: file_url,
        json_schema: extractionSchema
      });

      if (result.status === "success" && result.output && result.output.items) {
        const processedItems = result.output.items;
        
        let savedCount = 0;
        let skippedCount = 0;

        for (const item of processedItems) {
          try {
            let itemTranslation = allItems.find(it => {
              if (!it.synonyms || !Array.isArray(it.synonyms)) return false;
              return it.synonyms.some(langEntry => {
                return Object.values(langEntry).some(synonymList => {
                  if (Array.isArray(synonymList)) {
                    return synonymList.some(s => s.toLowerCase() === (item.english_recommendation || item.item_name).toLowerCase());
                  } else if (typeof synonymList === 'string') {
                    return synonymList.toLowerCase() === (item.english_recommendation || item.item_name).toLowerCase();
                  }
                  return false;
                });
              });
            });

            if (!itemTranslation) {
              const newItemTranslationId = generateItemId();
              
              // Generate image for the new item
              const imageResponse = await GenerateImage({ 
                prompt: `Professional, clean product photograph of ${item.english_recommendation || item.item_name}, on a white background` 
              });
              
              itemTranslation = await ItemTranslation.create({
                item_translation_id: newItemTranslationId,
                synonyms: [{ en: [item.english_recommendation || item.item_name] }],
                item_image_url: imageResponse?.url || '', // Use the generated image URL
              });
              setAllItems(prev => [...prev, itemTranslation]);
            }

            const existingUserItems = await UserItem.filter({
              item_translation_id: itemTranslation.item_translation_id
            });

            if (existingUserItems.length === 0) {
              await UserItem.create({
                item_translation_id: itemTranslation.item_translation_id,
                local_name: item.item_name,
              });
              savedCount++;
            } else {
              skippedCount++;
            }
          } catch (itemError) {
            console.error(`Failed to save item "${item.item_name}":`, itemError);
          }
        }

        await fetchMyItems();
        setShowUploadSection(false);
        
        if (savedCount > 0) {
          setError(null);
          alert(`Successfully added ${savedCount} new item${savedCount > 1 ? 's' : ''} to your list!${skippedCount > 0 ? ` (${skippedCount} already existed)` : ''}`);
        } else if (skippedCount > 0) {
          setError("All items from the list were already in your collection.");
        }
      } else {
        throw new Error(`Could not read items from the note. Please ensure the image is clear and contains a list of items.`);
      }
    } catch (e) {
      console.error("Upload/extraction error:", e);
      setError(`Failed to process the uploaded note: ${e.message || 'Unknown error'}. Please try adding items manually instead.`);
    } finally {
      setIsProcessingNote(false);
    }
  };

  const handleAddNewItem = async () => {
    if (!newItemName.trim()) {
      setError("Item name cannot be empty.");
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      let itemTranslation = allItems.find(item => {
        if (!item.synonyms || !Array.isArray(item.synonyms)) return false;
        
        return item.synonyms.some(langEntry => {
          return Object.values(langEntry).some(syns => {
            if (Array.isArray(syns)) {
              return syns.some(s => s.toLowerCase() === newItemName.trim().toLowerCase());
            } else if (typeof syns === 'string') {
              return syns.toLowerCase() === newItemName.trim().toLowerCase();
            }
            return false;
          });
        });
      });

      if (!itemTranslation) {
        const newItemTranslationId = generateItemId();
        
        // Generate image for the new item
        const imageResponse = await GenerateImage({ 
          prompt: `Professional, clean product photograph of ${newItemName.trim()}, on a white background` 
        });
        
        itemTranslation = await ItemTranslation.create({
          item_translation_id: newItemTranslationId,
          synonyms: [{ en: [newItemName.trim()] }],
          item_image_url: imageResponse?.url || '', // Use the generated image URL
        });
        setAllItems(prev => [...prev, itemTranslation]);
      }

      const existingUserItems = await UserItem.filter({
        item_translation_id: itemTranslation.item_translation_id
      });

      if (existingUserItems.length === 0) {
        await UserItem.create({
          item_translation_id: itemTranslation.item_translation_id,
          local_name: newItemName.trim(),
        });

        await fetchMyItems();
        setNewItemName('');
        setShowAddForm(false);
        setError(null);
      } else {
        setError("This item is already in your list.");
      }
    } catch (e) {
      console.error("Failed to add new item:", e);
      setError("Failed to add item. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center text-center py-16">
          <Loader2 className="w-12 h-12 animate-spin text-orange-500" />
          <p className="mt-4 text-gray-600">Loading your items...</p>
        </div>
      );
    }

    if (error && error.includes('logged in')) {
      return (
        <div className="flex flex-col items-center justify-center text-center py-16 bg-red-50 border border-red-200 rounded-lg">
          <Frown className="w-12 h-12 text-red-500" />
          <p className="mt-4 font-semibold text-red-800">{error}</p>
          <Button onClick={() => User.login()} className="mt-4">Login</Button>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {showAddForm && (
          <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
            <div className="flex flex-col sm:flex-row gap-3 items-center">
              <Input
                placeholder="Enter item name (e.g., Milk, Rice, etc.)"
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddNewItem()}
                className="flex-1 w-full"
                autoFocus
              />
              <div className="flex gap-3 w-full sm:w-auto">
                <Button
                  onClick={handleAddNewItem}
                  disabled={!newItemName.trim() || isSaving}
                  className="bg-green-600 hover:bg-green-700 w-1/2 sm:w-auto"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Add'}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowAddForm(false);
                    setNewItemName('');
                    setError(null);
                  }}
                  className="w-1/2 sm:w-auto"
                >
                  Cancel
                </Button>
              </div>
            {error && !error.includes('logged in') && (
              <p className="mt-2 text-sm text-red-600">{error}</p>
            )}
            </div>
          </div>
        )}

        {showUploadSection && (
          <div className="space-y-4">
            <NoteUploadSection onUpload={handleNoteUpload} isProcessing={isProcessingNote} />
            <Button
              variant="outline"
              onClick={() => {
                setShowUploadSection(false);
                setError(null);
              }}
              className="w-full"
            >
              Cancel Upload
            </Button>
          </div>
        )}

        {myItems.length === 0 && !showAddForm && !showUploadSection ? (
          <div className="flex flex-col items-center justify-center text-center py-16 bg-gray-100 rounded-lg">
            <Inbox className="w-12 h-12 text-gray-400" />
            <h3 className="mt-4 text-lg font-medium text-gray-900">Your item list is empty</h3>
            <p className="mt-1 text-sm text-gray-500">Add items manually or upload your shopping list.</p>
            <div className="flex flex-col sm:flex-row gap-3 mt-4">
              <Button onClick={() => setShowAddForm(true)}>Add New Item</Button>
              <Button variant="outline" onClick={() => setShowUploadSection(true)}>
                <Upload className="w-4 h-4 mr-2" />
                Upload Shopping List
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {myItems.map(item => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="text-center md:text-left mb-4 md:mb-0">
          <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 tracking-tight">
            My Saved Items
          </h1>
          <p className="mt-2 max-w-2xl mx-auto md:mx-0 text-lg text-gray-600">
            All your saved items in one place. Click any item to check its latest prices.
          </p>
        </div>
        {myItems.length > 0 && !showAddForm && !showUploadSection && (
          <div className="flex gap-3">
            <Button
              onClick={() => setShowUploadSection(true)}
              variant="outline"
              className="w-full md:w-auto"
            >
              <Upload className="w-4 h-4 mr-2" />
              Upload List
            </Button>
            <Button
              onClick={() => {
                setShowAddForm(true);
                setError(null);
              }}
              className="bg-orange-600 hover:bg-orange-700 w-full md:w-auto"
            >
              + Add Item
            </Button>
          </div>
        )}
      </div>

      {error && !error.includes('logged in') && !showAddForm && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {renderContent()}
    </div>
  );
}
