import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ImageOff } from 'lucide-react';

export default function ItemCard({ item }) {
  const { translation, local_name } = item;
  
  if (!translation) {
    return null;
  }

  const englishName = (() => {
    if (!translation.synonyms || !Array.isArray(translation.synonyms) || translation.synonyms.length === 0) {
      return 'Unnamed Item';
    }
    
    const enEntry = translation.synonyms.find(entry => entry.en);
    if (enEntry && enEntry.en && enEntry.en.length > 0) {
      return enEntry.en[0];
    }
    
    return 'Unnamed Item';
  })();

  const searchUrl = createPageUrl(`Home?item_translation_id=${translation.item_translation_id}`);

  return (
    <Link to={searchUrl} className="block group">
      <Card className="overflow-hidden h-full flex flex-col hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
        <div className="aspect-square w-full bg-gray-100 flex items-center justify-center overflow-hidden">
          {translation.item_image_url ? (
            <img 
              src={translation.item_image_url} 
              alt={englishName} 
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
            />
          ) : (
            <ImageOff className="w-10 h-10 text-gray-400" />
          )}
        </div>
        <CardContent className="p-4 flex-grow flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-gray-800 leading-tight">{englishName}</h3>
            {local_name && local_name.toLowerCase() !== englishName.toLowerCase() && (
              <p className="text-sm text-orange-600 mt-1 font-medium">"{local_name}"</p>
            )}
          </div>
          <Badge variant="outline" className="mt-3 w-fit">Check Price</Badge>
        </CardContent>
      </Card>
    </Link>
  );
}