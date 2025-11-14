
import React, { useState, useEffect, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Loader2, MapPin, Locate, Languages, ShoppingBag } from 'lucide-react';
import { InvokeLLM } from '@/api/integrations';
import { User } from '@/api/entities';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const popularCities = [
  'Mumbai',
  'Delhi',
  'Bangalore',
  'Hyderabad',
  'Chennai',
  'Kolkata',
  'Pune',
  'Ahmedabad',
  'Jaipur',
  'Lucknow',
  'Chandigarh',
  'Gurgaon',
  'Noida',
  'Indore',
  'Kochi'
];

const languageNames = {
  en: 'English',
  hi: 'Hindi (हिन्दी)',
  bn: 'Bengali (বাংলা)',
  te: 'Telugu (తెలుగు)',
  ta: 'Tamil (தமிழ்)',
  mr: 'Marathi (मराठी)',
  gu: 'Gujarati (ગુજરાતી)',
  kn: 'Kannada (ಕನ್ನಡ)',
  ml: 'Malayalam (മലയാളം)',
  pa: 'Punjabi (ਪੰਜਾਬੀ)',
  or: 'Odia (ଓଡ଼ିଆ)',
  as: 'Assamese (অসমীয়া)'
};

const vegetableExamples = {
  en: ["Tomato", "Onion", "Potato", "Okra", "Spinach"],
  hi: ["टमाटर (Tomato)", "प्याज (Onion)", "आलू (Potato)", "भिंडी (Okra)"],
  bn: ["টমেটো (Tomato)", "পেঁয়াজ (Onion)", "আলু (Potato)", "ঢেঁড়স (Okra)"],
  te: ["టమోటా (Tomato)", "ఉల్లిపాయ (Onion)", "బంగాళాదుంప (Potato)", "బెండకాయ (Okra)"],
  ta: ["தக்காளி (Tomato)", "வெங்காயம் (Onion)", "உருளைக்கிழங்கு (Potato)", "வெண்டைக்காய் (Okra)"],
  mr: ["टोमॅटो (Tomato)", "कांदा (Onion)", "बटाटा (Potato)", "भेंडी (Okra)"],
  gu: ["ટામેટાં (Tomato)", "ડુંગળી (Onion)", "બટાકા (Potato)", "ભીંડા (Okra)"],
  kn: ["ಟೊಮೇಟೊ (Tomato)", "ಈರುಳ್ಳಿ (Onion)", "ಆಲೂಗಡ್ಡೆ (Potato)", "ಬೆಂಡೆಕಾಯಿ (Okra)"],
  ml: ["തക്കാളി (Tomato)", "ഉള്ളി (Onion)", "ഉരുളക്കിഴങ്ങ് (Potato)", "വെണ്ട (Okra)"],
  pa: ["ਟਮਾਟਰ (Tomato)", "ਪਿਆਜ਼ (Onion)", "ਆਲੂ (Potato)", "ਭਿੰਡੀ (Okra)"],
  or: ["ଟମାଟୋ (Tomato)", "ପିଆଜ (Onion)", "ଆଳୁ (Potato)", "ଭେଣ୍ଡି (Okra)"],
  as: ["টমেটো (Tomato)", "পিঁয়াজ (Onion)", "আলু (Potato)", "ভেণ্ডি (Okra)"]
};

export default function SearchBar({ onSearch, isLoading, location, setLocation, setLanguage, hasUploadedItems, allItems }) {
  const [inputValue, setInputValue] = useState('');
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [filteredItems, setFilteredItems] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showLanguageDialog, setShowLanguageDialog] = useState(false);
  const [detectedLanguage, setDetectedLanguage] = useState(null);
  const [detectedLanguageName, setDetectedLanguageName] = useState('');
  const [currentLanguage, setCurrentLanguage] = useState('en');

  useEffect(() => {
    if (location) {
      InvokeLLM({
        prompt: `What is the primary local language spoken in ${location}, India? Please provide only the ISO 639-1 Alpha-2 language code (e.g., "hi" for Hindi, "bn" for Bengali, "te" for Telugu, "ta" for Tamil, "mr" for Marathi, "en" for English). Return ONLY the 2-letter code, nothing else.`
      }).then(async (langCode) => {
        if (langCode && langCode.trim()) {
          const code = langCode.trim().toLowerCase();
          
          try {
            const currentUser = await User.me();
            if (!currentUser.language || currentUser.language === 'en') {
              // User hasn't set a language preference yet or it's default English
              setDetectedLanguage(code);
              setDetectedLanguageName(languageNames[code] || code);
              setShowLanguageDialog(true);
            } else {
              // User already has a language preference, respect it
              setLanguage(currentUser.language);
              setCurrentLanguage(currentUser.language);
            }
          } catch (e) {
            console.log("User not logged in or error fetching user data");
            // If user not logged in or error, still show dialog if language detected
            setDetectedLanguage(code);
            setDetectedLanguageName(languageNames[code] || code);
            setShowLanguageDialog(true);
          }
        }
      }).catch(e => console.error("Failed to get language for location:", e));
    }
  }, [location, setLanguage]);

  const handleLanguageConfirm = async (confirmed) => {
    if (confirmed && detectedLanguage) {
      setLanguage(detectedLanguage);
      setCurrentLanguage(detectedLanguage);
      try {
        await User.updateMyUserData({ language: detectedLanguage });
      } catch (e) {
        console.error("Failed to update user language:", e);
      }
    } else {
      // User declined, keep English
      setLanguage('en');
      setCurrentLanguage('en');
      try {
        await User.updateMyUserData({ language: 'en' });
      } catch (e) {
        console.error("Failed to update user language:", e);
      }
    }
    setShowLanguageDialog(false);
  };

  useEffect(() => {
    // Get user's language preference on load
    User.me().then(user => {
      if (user.language) {
        setCurrentLanguage(user.language);
        setLanguage(user.language);
      }
    }).catch(e => {
      console.log("User not logged in or error fetching user data during initial load, defaulting to English.");
      setCurrentLanguage('en');
      setLanguage('en');
    });
  }, [setLanguage]);

  useEffect(() => {
    if (inputValue.length > 0 && allItems.length > 0) {
      const searchTerm = inputValue.toLowerCase();
      const filtered = allItems.filter(item => {
        if (item.synonyms && Array.isArray(item.synonyms)) {
          return item.synonyms.some(langEntry => {
            return Object.values(langEntry).some(synonymList => {
              if (Array.isArray(synonymList)) {
                return synonymList.some(syn => syn.toLowerCase().includes(searchTerm));
              } else if (typeof synonymList === 'string') {
                return synonymList.toLowerCase().includes(searchTerm);
              }
              return false;
            });
          });
        }
        return false;
      }).slice(0, 8);
      
      setFilteredItems(filtered);
      setShowSuggestions(filtered.length > 0);
    } else {
      setFilteredItems([]);
      setShowSuggestions(false);
    }
  }, [inputValue, allItems]);

  const detectLocation = useCallback(async () => {
    if (!navigator.geolocation) {
      console.log('Geolocation is not supported by this browser');
      return;
    }

    setIsDetectingLocation(true);
    
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          console.log('Got coordinates:', latitude, longitude);
          
          const response = await InvokeLLM({
            prompt: `Based on the GPS coordinates ${latitude}, ${longitude}, what is the name of the city or town in India? Please respond with only the city name, nothing else. For example: "Mumbai" or "Delhi" or "Bangalore".`,
            add_context_from_internet: true
          });
          
          console.log('Location API response:', response);
          
          if (response && response.trim()) {
            const detectedCity = response.trim().replace(/['"]/g, '');
            console.log('Detected city:', detectedCity);
            
            const matchingCity = popularCities.find(city => 
              city.toLowerCase() === detectedCity.toLowerCase() ||
              detectedCity.toLowerCase().includes(city.toLowerCase()) ||
              city.toLowerCase().includes(detectedCity.toLowerCase())
            );
            
            if (matchingCity) {
              console.log('Matched with popular city:', matchingCity);
              setLocation(matchingCity);
            } else {
              console.log('Using detected city as-is:', detectedCity);
              setLocation(detectedCity);
            }
          } else {
            console.log('No city name received from API');
          }
        } catch (error) {
          console.error('Failed to get city name from coordinates:', error);
          try {
            const fallbackResponse = await InvokeLLM({
              prompt: `Location: ${position.coords.latitude}, ${position.coords.longitude}. City name in India?`,
              add_context_from_internet: true
            });
            if (fallbackResponse && fallbackResponse.trim()) {
              const cityName = fallbackResponse.trim().split(' ')[0];
              console.log('Fallback detected city:', cityName);
              setLocation(cityName);
            }
          } catch (fallbackError) {
            console.error('Fallback location detection also failed:', fallbackError);
          }
        } finally {
          setIsDetectingLocation(false);
        }
      },
      (error) => {
        console.error('Geolocation error:', error);
        setIsDetectingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 300000
      }
    );
  }, [setLocation]); 

  useEffect(() => {
    if (!location) {
      detectLocation();
    }
  }, [detectLocation, location]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setShowSuggestions(false);
    onSearch({ product: inputValue, location });
  };

  const handleItemSelect = (item) => {
    let primaryName = '';
    if (item.synonyms && Array.isArray(item.synonyms) && item.synonyms.length > 0) {
      const enEntry = item.synonyms.find(entry => entry.en);
      if (enEntry && enEntry.en && enEntry.en.length > 0) {
        primaryName = enEntry.en[0];
      } else {
        const firstLang = Object.keys(item.synonyms[0])[0];
        const firstSynonyms = item.synonyms[0][firstLang];
        primaryName = Array.isArray(firstSynonyms) ? firstSynonyms[0] : firstSynonyms;
      }
    }
    
    setInputValue(primaryName);
    setShowSuggestions(false);
    onSearch({ product: primaryName, location });
  };

  const getPlaceholder = () => {
    const examples = vegetableExamples[currentLanguage] || vegetableExamples.en;
    const randomExample = examples[Math.floor(Math.random() * examples.length)];
    return `e.g., ${randomExample}`;
  };

  return (
    <>
      <form onSubmit={handleSubmit} className={`max-w-4xl mx-auto space-y-4 transition-opacity ${hasUploadedItems ? 'opacity-50' : 'opacity-100'}`}>
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <div className="flex gap-2 p-1.5 bg-white border rounded-full shadow-lg focus-within:ring-2 focus-within:ring-orange-500 transition">
              <Search className="w-5 h-5 ml-3 text-gray-400 self-center" />
              <Input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onFocus={() => inputValue.length > 0 && filteredItems.length > 0 && setShowSuggestions(true)}
                placeholder={getPlaceholder()}
                className="flex-grow border-none focus:ring-0 shadow-none text-base p-0 h-11"
                disabled={isLoading || hasUploadedItems}
                autoFocus={!hasUploadedItems}
                autoComplete="off"
              />
            </div>

            {showSuggestions && filteredItems.length > 0 && (
              <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-64 overflow-y-auto">
                {filteredItems.map((item) => {
                  let primaryName = 'Unknown Item';
                  let otherSynonyms = [];
                  
                  if (item.synonyms && Array.isArray(item.synonyms) && item.synonyms.length > 0) {
                    // Try to get name in user's current language first
                    const currentLangEntry = item.synonyms.find(entry => entry[currentLanguage]);
                    const enEntry = item.synonyms.find(entry => entry.en);

                    if (currentLangEntry && currentLangEntry[currentLanguage] && currentLangEntry[currentLanguage].length > 0) {
                      primaryName = currentLangEntry[currentLanguage][0];
                      otherSynonyms = currentLangEntry[currentLanguage].slice(1);
                    } else if (enEntry && enEntry.en && enEntry.en.length > 0) {
                      primaryName = enEntry.en[0];
                      otherSynonyms = enEntry.en.slice(1);
                    } else {
                      const firstLang = Object.keys(item.synonyms[0])[0];
                      const firstSynonyms = item.synonyms[0][firstLang];
                      if (Array.isArray(firstSynonyms)) {
                        primaryName = firstSynonyms[0];
                        otherSynonyms = firstSynonyms.slice(1);
                      } else {
                        primaryName = firstSynonyms;
                      }
                    }
                  }
                  
                  return (
                    <div
                      key={item.id}
                      className="px-4 py-3 cursor-pointer hover:bg-gray-50 border-b border-gray-100 last:border-b-0 flex items-center gap-3"
                      onClick={() => handleItemSelect(item)}
                    >
                      {item.item_image_url ? (
                        <img 
                          src={item.item_image_url} 
                          alt={primaryName}
                          className="w-12 h-12 object-cover rounded-md flex-shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-gray-100 rounded-md flex items-center justify-center flex-shrink-0">
                          <ShoppingBag className="w-6 h-6 text-gray-400" />
                        </div>
                      )}
                      <div className="flex-1">
                        <div className="font-medium text-gray-900">{primaryName}</div>
                        {item.lastKnownPrice && (
                          <div className="text-sm text-gray-600 mt-0.5 flex items-center gap-1">
                            ₹{item.lastKnownPrice}
                            {item.lastPriceUpdate && (
                              <span className="text-xs text-gray-400 ml-1">
                                (updated {new Date(item.lastPriceUpdate).toLocaleDateString()})
                              </span>
                            )}
                          </div>
                        )}
                        {otherSynonyms.length > 0 && (
                          <div className="text-xs text-gray-400 mt-1">
                            Also: {otherSynonyms.slice(0, 2).join(', ')}
                            {otherSynonyms.length > 2 && '...'}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex gap-2 p-1.5 bg-white border rounded-full shadow-lg focus-within:ring-2 focus-within:ring-orange-500 transition min-w-48">
            {isDetectingLocation ? (
              <Loader2 className="w-5 h-5 ml-3 text-orange-500 animate-spin self-center" />
            ) : (
              <MapPin className="w-5 h-5 ml-3 text-gray-400 self-center" />
            )}
            <Select value={location} onValueChange={setLocation} disabled={isLoading || isDetectingLocation}>
              <SelectTrigger className="border-none focus:ring-0 shadow-none text-base h-11">
                <SelectValue placeholder={isDetectingLocation ? "Detecting location..." : "Select your city"} />
              </SelectTrigger>
              <SelectContent>
                {location && !popularCities.includes(location) && (
                  <SelectItem value={location}>{location} (Detected)</SelectItem>
                )}
                {popularCities.map((city) => (
                  <SelectItem key={city} value={city}>
                    {city}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={detectLocation}
              disabled={isDetectingLocation || isLoading}
              className="mr-1"
              title="Detect my location"
            >
              {isDetectingLocation ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Locate className="w-4 h-4" />
              )}
            </Button>
          </div>

          <Button
            type="submit"
            className="rounded-full bg-gradient-to-r from-orange-500 to-red-500 text-white font-bold px-6 h-11 text-base hover:opacity-90 transition-opacity"
            disabled={isLoading || !inputValue}
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              'Search'
            )}
          </Button>
        </div>
        
        {showSuggestions && (
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setShowSuggestions(false)}
          />
        )}
      </form>

      <Dialog open={showLanguageDialog} onOpenChange={setShowLanguageDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Languages className="w-6 h-6 text-orange-600" />
              Set Your Preferred Language
            </DialogTitle>
            <DialogDescription className="text-base pt-2">
              Based on your location in <strong>{location}</strong>, we detected that <strong>{detectedLanguageName}</strong> might be your preferred language.
              <br /><br />
              Would you like to set this as your default language? This will help us show item names in your local language when available.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => handleLanguageConfirm(false)}
            >
              No, use English
            </Button>
            <Button
              className="bg-green-600 hover:bg-green-700"
              onClick={() => handleLanguageConfirm(true)}
            >
              Yes, use {detectedLanguageName}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
