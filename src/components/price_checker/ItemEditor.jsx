import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Check, X, Plus, RefreshCw, Loader2 } from 'lucide-react';
import { ItemTranslation } from '@/api/entities';
import { GenerateImage } from '@/api/integrations';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

export default function ItemEditor({ item, onSave, onCancel, isAdmin, setItemImageUrl }) {
  const [unit, setUnit] = useState(item.unit || '');
  const [price, setPrice] = useState(item.price || '');
  const [synonymsByLang, setSynonymsByLang] = useState({});
  const [newSynonym, setNewSynonym] = useState('');
  const [newSynonymLang, setNewSynonymLang] = useState('en');
  const [isLoading, setIsLoading] = useState(true);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [itemTranslation, setItemTranslation] = useState(null);

  useEffect(() => {
    const fetchDetails = async () => {
      if (!item.item_translation_id) {
        setSynonymsByLang({ en: [item.item_name] });
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      try {
        const translations = await ItemTranslation.filter({ item_translation_id: item.item_translation_id });
        if (translations.length > 0) {
          const translation = translations[0];
          setItemTranslation(translation);
          
          // Convert array of language objects to flat object
          const langMap = {};
          if (translation.synonyms && Array.isArray(translation.synonyms)) {
            translation.synonyms.forEach(langEntry => {
              Object.entries(langEntry).forEach(([lang, syns]) => {
                if (!langMap[lang]) langMap[lang] = [];
                if (Array.isArray(syns)) {
                  langMap[lang].push(...syns);
                } else if (typeof syns === 'string') {
                  langMap[lang].push(syns);
                }
              });
            });
          }
          setSynonymsByLang(langMap);
        } else {
          setSynonymsByLang({ en: [item.item_name] });
        }
      } catch (error) {
        console.error("Failed to fetch item details:", error);
        setSynonymsByLang({ en: [item.item_name] });
      } finally {
        setIsLoading(false);
      }
    };
    fetchDetails();
  }, [item.item_translation_id, item.item_name]);

  const handleSave = () => {
    const numericPrice = parseFloat(price);
    const langs = Object.keys(synonymsByLang);
    const hasValidSynonym = langs.some(lang => synonymsByLang[lang] && synonymsByLang[lang].length > 0 && synonymsByLang[lang].some(s => s.trim()));

    if (hasValidSynonym && !isNaN(numericPrice)) {
      // Convert back to array format
      const synonymsArray = Object.entries(synonymsByLang).map(([lang, syns]) => ({
        [lang]: syns.map(s => s.trim()).filter(s => s)
      })).filter(entry => Object.values(entry)[0].length > 0);
      
      // Get primary name
      let primaryName = '';
      if (synonymsByLang.en && synonymsByLang.en[0]) {
        primaryName = synonymsByLang.en[0].trim();
      } else if (langs.length > 0 && synonymsByLang[langs[0]] && synonymsByLang[langs[0]][0]) {
        primaryName = synonymsByLang[langs[0]][0].trim();
      }

      if (!primaryName) {
        alert("At least one synonym is required for the item name.");
        return;
      }

      onSave({
        item_name: primaryName,
        unit: unit.trim(),
        price: numericPrice,
        synonyms: synonymsArray,
      });
    } else {
      alert("Please ensure at least one synonym is entered and the price is a valid number.");
    }
  };

  const handleAddSynonym = (e) => {
    e.preventDefault();
    if (newSynonym.trim()) {
      setSynonymsByLang(prev => {
        const currentSynonyms = prev[newSynonymLang] || [];
        if (!currentSynonyms.some(s => s.toLowerCase() === newSynonym.trim().toLowerCase())) {
            return {
                ...prev,
                [newSynonymLang]: [...currentSynonyms, newSynonym.trim()]
            };
        }
        return prev;
      });
      setNewSynonym('');
    }
  };

  const handleRemoveSynonym = (lang, synonym) => {
    setSynonymsByLang(prev => {
      const updated = { ...prev };
      updated[lang] = updated[lang].filter(s => s !== synonym);
      if (updated[lang].length === 0) {
        delete updated[lang];
      }
      return updated;
    });
  };

  const handleRegenerateImage = async () => {
    if (!item.item_translation_id || isRegenerating) return;

    let primaryName = '';
    const langs = Object.keys(synonymsByLang);
    if (synonymsByLang.en && synonymsByLang.en[0]) {
      primaryName = synonymsByLang.en[0].trim();
    } else if (langs.length > 0 && synonymsByLang[langs[0]] && synonymsByLang[langs[0]][0]) {
      primaryName = synonymsByLang[langs[0]][0].trim();
    }

    if (!primaryName) {
        alert("Cannot regenerate image without a primary name (at least one synonym).");
        return;
    }

    setIsRegenerating(true);
    try {
        const imageResponse = await GenerateImage({ prompt: `Professional, clean product photograph of ${primaryName}, on a white background` });
        if (imageResponse?.url) {
            await ItemTranslation.update(item.item_translation_id, { item_image_url: imageResponse.url });
            setItemImageUrl(imageResponse.url);
            setItemTranslation(prev => ({...prev, item_image_url: imageResponse.url}));
        }
    } catch(e) {
        console.error("Failed to regenerate image", e);
        alert("Failed to regenerate image. Please try again.");
    } finally {
        setIsRegenerating(false);
    }
  };

  const languageNames = {
    en: 'English',
    hi: 'Hindi',
    bn: 'Bengali',
    te: 'Telugu',
    mr: 'Marathi',
    ta: 'Tamil',
    gu: 'Gujarati',
    kn: 'Kannada',
    ml: 'Malayalam',
    pa: 'Punjabi',
    or: 'Odia',
    as: 'Assamese'
  };

  return (
    <div className="space-y-4">
      <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg space-y-3">
        <div>
          <label className="text-xs font-medium text-gray-600">Synonyms by Language</label>
          {isLoading ? (
            <div className="space-y-2 mt-1">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-5 w-32" />
            </div>
          ) : (
            <div className="space-y-2 mt-1">
              {Object.entries(synonymsByLang).map(([lang, syns]) => (
                <div key={lang} className="flex flex-wrap gap-1">
                  <Badge variant="outline" className="font-mono text-xs">{languageNames[lang] || lang} ({lang})</Badge>
                  {syns.map((syn, i) => (
                    <Badge key={i} variant="secondary" className="flex items-center gap-1">
                      {syn}
                      <button 
                        onClick={() => handleRemoveSynonym(lang, syn)} 
                        className="ml-1 rounded-full hover:bg-gray-300 p-0.5"
                        disabled={Object.keys(synonymsByLang).length === 1 && syns.length === 1}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleAddSynonym} className="flex items-center gap-2">
          <select
            value={newSynonymLang}
            onChange={(e) => setNewSynonymLang(e.target.value)}
            className="h-8 text-sm border rounded px-2"
          >
            {Object.entries(languageNames).map(([code, name]) => (
              <option key={code} value={code}>{name} ({code})</option>
            ))}
          </select>
          <Input
            placeholder="Add synonym..."
            value={newSynonym}
            onChange={(e) => setNewSynonym(e.target.value)}
            className="h-8 text-sm flex-1"
          />
          <Button type="submit" size="icon" variant="outline" className="h-8 w-8 flex-shrink-0">
            <Plus className="w-4 h-4" />
          </Button>
        </form>
        
        <div className="space-y-2">
           <Input
              placeholder="Unit (e.g., 1kg, 500g)"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="h-8 text-sm"
            />
            <Input
              type="number"
              placeholder="Price"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="h-8 text-sm"
            />
        </div>

        <div className="flex items-center gap-2 justify-between pt-2">
          {isAdmin && item.item_translation_id && (
            <Button size="icon" variant="ghost" onClick={handleRegenerateImage} disabled={isRegenerating} title="Regenerate image">
                {isRegenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            </Button>
          )}
          <div className="flex items-center gap-2 justify-end flex-1">
            <Button size="icon" variant="ghost" onClick={onCancel}>
                <X className="w-4 h-4" />
            </Button>
            <Button size="icon" onClick={handleSave} className="bg-green-600 hover:bg-green-700">
                <Check className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}