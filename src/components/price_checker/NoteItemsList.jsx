
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { List, Check, Edit } from 'lucide-react';
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import ItemEditor from './ItemEditor';
import { Checkbox } from "@/components/ui/checkbox";

export default function NoteItemsList({ items, onSelectItem, selectedIndex, onSaveCorrection, listSelection, onListSelectionToggle, isAdmin, setItemImageUrl }) {
  const [editingIndex, setEditingIndex] = useState(null);

  const handleSave = (index, updatedItem) => {
    onSaveCorrection(index, updatedItem);
    setEditingIndex(null); // Close the input form
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-3">
          <List className="w-6 h-6 text-orange-500" />
          <span>Items from Your Note</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-gray-600 mb-4">Use the checkboxes to create your final list. Click an item to search for prices.</p>
        <ScrollArea>
          <div className="flex gap-4 pb-4">
            {items.map((item) => (
              <div key={item.originalIndex} className="flex-shrink-0 w-56">
                {editingIndex === item.originalIndex ? (
                  <ItemEditor 
                    item={item}
                    onSave={(updatedItem) => handleSave(item.originalIndex, updatedItem)}
                    onCancel={() => setEditingIndex(null)}
                    isAdmin={isAdmin}
                    setItemImageUrl={setItemImageUrl}
                  />
                ) : (
                  <div className={`p-3 rounded-lg border transition-all ${selectedIndex === item.originalIndex ? 'bg-orange-600 text-white border-orange-700' : 'bg-white hover:border-gray-300'}`}>
                    <div className="flex items-start justify-between gap-2">
                       <div className="flex-1 cursor-pointer" onClick={() => onSelectItem(item.originalIndex)}>
                          <span className="font-bold text-base break-words">{item.item_name}</span>
                          {item.original_name !== item.item_name && (
                            <span className={`block text-xs ${selectedIndex === item.originalIndex ? 'text-orange-200' : 'text-gray-400'}`}>
                              Original: {item.original_name}
                            </span>
                          )}
                          {item.unit && <span className={`block text-xs ${selectedIndex === item.originalIndex ? 'text-orange-200' : 'text-gray-500'}`}>{item.unit}</span>}
                       </div>
                       {selectedIndex === item.originalIndex && (
                          <Check className="w-5 h-5 text-white flex-shrink-0" />
                        )}
                    </div>
                    <div className="flex items-center justify-between mt-2 pt-2 border-t">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id={`item-select-${item.originalIndex}`}
                          checked={!!listSelection[item.originalIndex]}
                          onCheckedChange={() => onListSelectionToggle(item.originalIndex)}
                          className={selectedIndex === item.originalIndex ? 'data-[state=checked]:bg-white data-[state=checked]:text-orange-600' : ''}
                        />
                        <label htmlFor={`item-select-${item.originalIndex}`} className={`text-sm font-medium ${selectedIndex === item.originalIndex ? 'text-orange-100' : 'text-gray-600'}`}>
                          Add to list
                        </label>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className={`h-7 w-7 ${selectedIndex === item.originalIndex ? 'text-orange-100 hover:bg-orange-700 hover:text-white' : 'text-orange-600 hover:bg-orange-100'}`}
                        onClick={() => setEditingIndex(item.originalIndex)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
