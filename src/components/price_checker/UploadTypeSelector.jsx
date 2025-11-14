
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ShoppingCart, Tractor, User, Shield } from 'lucide-react';

export default function UploadTypeSelector({ onSelectType, selectedType, isAdmin }) {
  return (
    <Card className="border-2 border-green-200">
      <CardHeader>
        <CardTitle className="text-center text-xl">
          How would you like to use InstaPrice today?
        </CardTitle>
        <p className="text-center text-sm text-gray-600">Choose your preferred way to compare prices or support farmers</p>
      </CardHeader>
      <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Button
          variant={selectedType === 'shopping_list' ? 'default' : 'outline'}
          onClick={() => onSelectType('shopping_list')}
          className={`h-32 flex flex-col items-center gap-3 text-center ${
            selectedType === 'shopping_list' 
              ? 'bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600' 
              : 'hover:border-orange-400'
          }`}
        >
          <ShoppingCart className="w-10 h-10" />
          <div>
            <div className="font-semibold text-base">Compare Online Prices</div>
            <div className="text-xs opacity-70 mt-1">Upload your handwritten grocery list</div>
          </div>
        </Button>
        
        <Button
          variant={selectedType === 'farmer_prices' ? 'default' : 'outline'}
          onClick={() => isAdmin ? onSelectType('farmer_prices') : null}
          disabled={!isAdmin}
          className={`h-32 flex flex-col items-center gap-3 text-center relative ${
            selectedType === 'farmer_prices'
              ? 'bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800'
              : 'hover:border-green-400'
          } ${!isAdmin ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          <div className="flex items-center gap-2">
            <Tractor className="w-10 h-10" />
            {!isAdmin && <Shield className="w-5 h-5 text-orange-500 absolute top-2 right-2" />}
          </div>
          <div>
            <div className="font-semibold text-base">
              Share Farm Produce Prices
              {!isAdmin && <span className="text-xs text-orange-600 ml-1">(Admin Only)</span>}
            </div>
            <div className="text-xs opacity-70 mt-1">Help farmers sell directly to consumers</div>
          </div>
        </Button>
      </CardContent>
    </Card>
  );
}
