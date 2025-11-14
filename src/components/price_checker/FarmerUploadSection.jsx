import React, { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { UploadCloud, FileImage, Loader2, Tractor } from 'lucide-react';

export default function FarmerUploadSection({ onUpload, isProcessing }) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [farmName, setFarmName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragActive(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragActive(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (file.type.startsWith('image/')) {
        onUpload(file, { farmName, contactInfo });
      }
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      onUpload(file, { farmName, contactInfo });
    }
  };

  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <Card className={`transition-all ${isDragActive ? 'border-green-500 bg-green-50' : 'border-gray-200'}`}>
      <CardHeader>
        <CardTitle className="flex items-center gap-3">
          <Tractor className="w-6 h-6 text-green-600" />
          Upload Your Produce Price List
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            placeholder="Farm name (optional)"
            value={farmName}
            onChange={(e) => setFarmName(e.target.value)}
          />
          <Input
            placeholder="Contact info (optional)"
            value={contactInfo}
            onChange={(e) => setContactInfo(e.target.value)}
          />
        </div>
        
        <div 
          className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={handleBrowseClick}
        >
          <input 
            ref={fileInputRef}
            type="file" 
            accept="image/*" 
            onChange={handleFileSelect} 
            className="hidden" 
          />
          {isProcessing ? (
            <div className="flex flex-col items-center justify-center gap-4">
              <Loader2 className="w-12 h-12 text-green-500 animate-spin" />
              <p className="font-semibold text-gray-700">Processing your price list...</p>
              <p className="text-sm text-gray-500">This might take a moment.</p>
            </div>
          ) : isDragActive ? (
            <div className="flex flex-col items-center justify-center gap-4">
              <UploadCloud className="w-12 h-12 text-green-600" />
              <p className="font-semibold text-gray-700">Drop the image here!</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-4">
              <UploadCloud className="w-12 h-12 text-gray-400" />
              <h3 className="text-lg font-semibold text-gray-800">Upload Your Price List</h3>
              <p className="text-sm text-gray-500">Drag & drop an image of your produce prices, or click to select a file.</p>
              <Button type="button" variant="outline" className="mt-2 gap-2">
                <FileImage className="w-4 h-4" />
                Browse File
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}