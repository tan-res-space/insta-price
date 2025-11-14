import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Tractor, TrendingDown, Heart } from 'lucide-react';

export default function FarmerAwarenessSection() {
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    {
      icon: Tractor,
      iconColor: "text-green-600",
      title: "Indian Farmers Feed 1.4 Billion People",
      description: "Yet they remain among the poorest, struggling despite their hard work.",
    },
    {
      icon: TrendingDown,
      iconColor: "text-red-600",
      title: "The Middleman Problem",
      description: "Commission agents take 30-50% of profits, leaving farmers with barely enough.",
    },
    {
      icon: Heart,
      iconColor: "text-orange-600",
      title: "Direct Connection = Fair Prices",
      description: "InstaPrice helps farmers sell directly to you, ensuring fair compensation.",
    }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % 3);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const currentSlideData = slides[currentSlide];
  const Icon = currentSlideData.icon;

  return (
    <div className="relative overflow-hidden bg-gradient-to-r from-green-50 via-orange-50 to-green-50 rounded-xl border-2 border-green-200 shadow-md">
      <div className="relative p-4 md:p-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.4 }}
            className="flex items-center gap-4"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="bg-white rounded-full p-3 shadow-lg flex-shrink-0"
            >
              <Icon className={`w-8 h-8 ${currentSlideData.iconColor}`} />
            </motion.div>
            
            <div className="flex-1">
              <h3 className="text-lg md:text-xl font-bold text-gray-900 mb-1">
                {currentSlideData.title}
              </h3>
              <p className="text-sm text-gray-700">
                {currentSlideData.description}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="flex justify-center gap-1.5 mt-3">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                index === currentSlide 
                  ? 'w-6 bg-green-600' 
                  : 'w-1.5 bg-gray-300 hover:bg-gray-400'
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      </div>

      <motion.div
        className="absolute bottom-0 left-0 right-0 h-0.5 bg-green-600"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 4, ease: "linear" }}
        key={currentSlide}
        style={{ transformOrigin: "left" }}
      />
    </div>
  );
}