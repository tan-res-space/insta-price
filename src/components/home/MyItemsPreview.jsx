
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Heart, Plus, ArrowRight } from 'lucide-react';
import { UserItem } from '@/api/entities';
import { ItemTranslation } from '@/api/entities';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

export default function MyItemsPreview() {
  const [myItems, setMyItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchItems = async () => {
      try {
        const userItems = await UserItem.list();
        if (userItems.length === 0) {
          setMyItems([]);
          setIsLoading(false);
          return;
        }

        const allTranslations = await ItemTranslation.list();
        const translationsMap = new Map(allTranslations.map(t => [t.item_translation_id, t]));

        const combinedItems = userItems
          .map(userItem => {
            const translation = translationsMap.get(userItem.item_translation_id);
            return translation ? { ...userItem, translation } : null;
          })
          .filter(item => item !== null)
          .slice(0, 6); // Show only first 6 items

        setMyItems(combinedItems);
      } catch (e) {
        console.error("Failed to fetch items:", e);
      } finally {
        setIsLoading(false);
      }
    };

    fetchItems();
  }, []);

  if (isLoading) return null;

  return (
    <Card className="border-2 border-orange-200">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Heart className="w-5 h-5 text-orange-600" />
            My Saved Items
          </CardTitle>
          <Link to={createPageUrl('MyItems')}>
            <Button variant="ghost" size="sm" className="text-orange-600">
              View All <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        {myItems.length === 0 ? (
          <div className="text-center py-4">
            <p className="text-sm text-gray-500 mb-3">No items saved yet</p>
            <Link to={createPageUrl('MyItems')}>
              <Button size="sm" className="bg-orange-600 hover:bg-orange-700">
                <Plus className="w-4 h-4 mr-2" />
                Add Items
              </Button>
            </Link>
          </div>
        ) : (
          <ScrollArea className="w-full">
            <div className="flex gap-3 pb-2">
              {myItems.map((item) => {
                const englishName = (() => {
                  if (!item.translation.synonyms || !Array.isArray(item.translation.synonyms) || item.translation.synonyms.length === 0) {
                    return 'Item';
                  }
                  const enEntry = item.translation.synonyms.find(entry => entry.en);
                  if (enEntry && enEntry.en && enEntry.en.length > 0) {
                    return enEntry.en[0];
                  }
                  return 'Item';
                })();
                
                const searchUrl = createPageUrl(`Home?item_translation_id=${item.translation.item_translation_id}`);
                
                return (
                  <Link key={item.id} to={searchUrl} className="flex-shrink-0 w-24">
                    <div className="bg-white border rounded-lg p-2 hover:shadow-md hover:-translate-y-0.5 transition-all">
                      {item.translation.item_image_url ? (
                        <div className="w-full h-16 mb-2 overflow-hidden rounded">
                          <img 
                            src={item.translation.item_image_url} 
                            alt={englishName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="w-full h-16 mb-2 bg-gray-100 rounded flex items-center justify-center">
                          <Heart className="w-6 h-6 text-gray-300" />
                        </div>
                      )}
                      <p className="text-xs font-medium text-gray-800 truncate">{englishName}</p>
                      {item.local_name && item.local_name.toLowerCase() !== englishName.toLowerCase() && (
                        <p className="text-xs text-orange-600 truncate">"{item.local_name}"</p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
