import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Zap, TrendingUp } from 'lucide-react';
import { ItemTranslation } from '@/api/entities';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

const popularVegetables = [
  'Tomato',
  'Onion', 
  'Potato',
  'Okra',
  'Spinach',
  'Carrot',
  'Cauliflower',
  'Brinjal',
  'Green Chili',
  'Coriander',
  'Capsicum',
  'Cucumber'
];

export default function QuickAccessItems() {
  const [quickItems, setQuickItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchQuickItems = async () => {
      try {
        const allItems = await ItemTranslation.list();
        
        // Find items matching popular vegetables
        const matched = popularVegetables.map(vegName => {
          return allItems.find(item => {
            if (!item.synonyms || !Array.isArray(item.synonyms)) return false;
            return item.synonyms.some(langEntry => {
              return Object.values(langEntry).some(synonymList => {
                if (Array.isArray(synonymList)) {
                  return synonymList.some(s => s.toLowerCase() === vegName.toLowerCase());
                } else if (typeof synonymList === 'string') {
                  return synonymList.toLowerCase() === vegName.toLowerCase();
                }
                return false;
              });
            });
          });
        }).filter(item => item !== undefined);

        setQuickItems(matched.slice(0, 8)); // Show top 8
      } catch (e) {
        console.error("Failed to fetch quick access items:", e);
      } finally {
        setIsLoading(false);
      }
    };

    fetchQuickItems();
  }, []);

  if (isLoading || quickItems.length === 0) return null;

  return (
    <Card className="border-2 border-green-200 bg-gradient-to-br from-green-50 to-white">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Zap className="w-5 h-5 text-green-600" />
          Quick Price Check
        </CardTitle>
        <p className="text-xs text-gray-600">Popular vegetables - compare prices instantly</p>
      </CardHeader>
      <CardContent>
        <ScrollArea className="w-full">
          <div className="flex gap-2 pb-2">
            {quickItems.map((item) => {
              const englishName = (() => {
                if (!item.synonyms || !Array.isArray(item.synonyms) || item.synonyms.length === 0) {
                  return 'Item';
                }
                const enEntry = item.synonyms.find(entry => entry.en);
                if (enEntry && enEntry.en && enEntry.en.length > 0) {
                  return enEntry.en[0];
                }
                return 'Item';
              })();
              
              const searchUrl = createPageUrl(`Home?item_translation_id=${item.item_translation_id}`);
              
              return (
                <Link key={item.id} to={searchUrl} className="flex-shrink-0">
                  <Button 
                    variant="outline" 
                    className="h-auto py-2 px-4 flex flex-col items-center gap-2 hover:bg-green-50 hover:border-green-400 transition-all group"
                  >
                    {item.item_image_url ? (
                      <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-gray-200 group-hover:border-green-400 transition-colors">
                        <img 
                          src={item.item_image_url} 
                          alt={englishName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                        <TrendingUp className="w-6 h-6 text-green-600" />
                      </div>
                    )}
                    <span className="text-xs font-medium text-gray-700 group-hover:text-green-700">
                      {englishName}
                    </span>
                  </Button>
                </Link>
              );
            })}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </CardContent>
    </Card>
  );
}