
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Plus, X, Edit3 } from 'lucide-react';

export default function ManualItemEntry({ onItemsAdded }) {
  const [items, setItems] = useState([{ item_name: '', unit: '', price: '' }]);

  const addItem = () => {
    setItems([...items, { item_name: '', unit: '', price: '' }]);
  };

  const removeItem = (index) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const updateItem = (index, field, value) => {
    const updatedItems = items.map((item, i) => 
      i === index ? { ...item, [field]: value } : item
    );
    setItems(updatedItems);
  };

  const handleSubmit = () => {
    const validItems = items
      .filter(item => item.item_name.trim() && item.price && !isNaN(parseFloat(item.price)))
      .map(item => ({
        item_name: item.item_name.trim(),
        unit: item.unit.trim(),
        price: parseFloat(item.price)
      }));

    if (validItems.length > 0) {
      onItemsAdded(validItems);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-3">
          <Edit3 className="w-6 h-6 text-orange-500" />
          <span>Enter Items Manually</span>
        </CardTitle>
        <p className="text-sm text-gray-600">Add items from your handwritten list manually</p>
      </CardHeader>
      <CardContent className="space-y-4">
        {items.map((item, index) => (
          <div key={index} className="flex gap-2 items-center">
            <Input
              placeholder="Item name (e.g., Milk)"
              value={item.item_name}
              onChange={(e) => updateItem(index, 'item_name', e.target.value)}
              className="flex-1"
            />
            <Input
              placeholder="Unit (e.g., 1L)"
              value={item.unit}
              onChange={(e) => updateItem(index, 'unit', e.target.value)}
              className="w-24"
            />
            <div className="flex items-center gap-1">
              <span className="text-gray-500">₹</span>
              <Input
                type="number"
                placeholder="Price"
                value={item.price}
                onChange={(e) => updateItem(index, 'price', e.target.value)}
                className="w-20"
              />
            </div>
            {items.length > 1 && (
              <Button
                variant="outline"
                size="icon"
                onClick={() => removeItem(index)}
                className="text-red-500 hover:text-red-700"
              >
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>
        ))}
        
        <div className="flex gap-3 pt-2">
          <Button variant="outline" onClick={addItem} className="flex-1">
            <Plus className="w-4 h-4 mr-2" />
            Add Another Item
          </Button>
          <Button onClick={handleSubmit} className="bg-orange-600 hover:bg-orange-700">
            Compare Prices
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
