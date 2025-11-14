import React, { useState, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { UploadCloud, FileImage, Loader2 } from 'lucide-react';

export default function NoteUploadSection({ onUpload, isProcessing }) {
  const [isDragActive, setIsDragActive] = useState(false);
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
        onUpload(file);
      }
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      onUpload(file);
    }
  };

  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <Card className={`transition-all ${isDragActive ? 'border-orange-500 bg-orange-50' : 'border-gray-200'}`}>
      <CardContent className="p-6">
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
              <Loader2 className="w-12 h-12 text-orange-500 animate-spin" />
              <p className="font-semibold text-gray-700">Reading your note...</p>
              <p className="text-sm text-gray-500">This might take a moment.</p>
            </div>
          ) : isDragActive ? (
            <div className="flex flex-col items-center justify-center gap-4">
              <UploadCloud className="w-12 h-12 text-orange-600" />
              <p className="font-semibold text-gray-700">Drop the image here!</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-4">
              <UploadCloud className="w-12 h-12 text-gray-400" />
              <h3 className="text-lg font-semibold text-gray-800">Upload Your Handwritten List</h3>
              <p className="text-sm text-gray-500">Drag & drop an image here, or click to select a file.</p>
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