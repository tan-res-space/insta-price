
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Store, Save, Edit, CircleDollarSign } from 'lucide-react';

export default function LocalPriceInputCard({ onSave, initialPrice, location }) {
  const [price, setPrice] = useState(initialPrice || '');
  const [isEditing, setIsEditing] = useState(!initialPrice);

  const handleSave = () => {
    const numericPrice = parseFloat(price);
    if (!isNaN(numericPrice) && numericPrice > 0) {
      onSave(numericPrice);
      setIsEditing(false);
    } else {
      // Handle invalid input, maybe show an error
      onSave(null); // Clear the price if input is invalid/empty
      setIsEditing(true);
    }
  };

  const handleEdit = () => {
    setIsEditing(true);
  };
  
  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSave();
    }
  };

  return (
    <Card className="border-l-4 border-green-500 bg-green-50/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-3 text-lg">
          <Store className="w-6 h-6 text-green-600" />
          <span>Your Local Market</span>
        </CardTitle>
        {location && <p className="text-sm text-gray-500 -mt-1 ml-9">in {location}</p>}
      </CardHeader>
      <CardContent>
        {isEditing ? (
          <div className="flex items-center gap-2">
            <CircleDollarSign className="w-5 h-5 text-gray-400" />
            <Input
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Enter price..."
              className="flex-1"
              autoFocus
            />
            <Button size="icon" onClick={handleSave} className="bg-green-600 hover:bg-green-700">
              <Save className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <p className="text-3xl font-bold text-gray-800">
              ₹{parseFloat(price).toFixed(2)}
            </p>
            <Button variant="outline" size="icon" onClick={handleEdit}>
              <Edit className="w-4 h-4" />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
