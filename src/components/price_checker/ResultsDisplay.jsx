
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { FarmerPrice } from '@/api/entities'; // Added import for FarmerPrice
import LocalPriceInputCard from './LocalPriceInputCard';
import { ExternalLink, ShoppingBasket, MapPin, CheckCircle, XCircle, Store } from 'lucide-react';

const storeLogos = {
    'Blinkit': 'https://cdn.icon-icons.com/icons2/3715/PNG/512/blinkit_logo_icon_230263.png',
    'Zepto': 'https://www.zeptonow.com/images/logo.png',
    'Swiggy Instamart': 'https://cdn.worldvectorlogo.com/logos/swiggy-instamart.svg'
};

const storeColors = {
    'Blinkit': 'border-orange-500',
    'Zepto': 'border-purple-500',
    'Swiggy Instamart': 'border-pink-500',
    'Other': 'border-gray-400',
    'Local Market': 'border-green-500',
    'Direct from Farm': 'border-green-500' // Added for consistency, though handled specifically
};

const ResultCard = ({ product, index }) => {
  const isLocal = product.store === 'Local Market';
  const isFarmer = product.store === 'Direct from Farm';
  const logo = isLocal || isFarmer ? null : storeLogos[product.store];
  const borderColor = isFarmer ? 'border-green-500' : (storeColors[product.store] || 'border-gray-400');
  const isAvailable = product.availability && !product.availability.toLowerCase().includes('not available');
  
  // Handle null or undefined prices
  const displayPrice = product.price ? product.price.toFixed(2) : '0.00';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
    >
      <Card className={`overflow-hidden hover:shadow-xl transition-shadow duration-300 border-l-4 ${borderColor}`}>
        <CardHeader className="flex flex-row items-start gap-4 pb-2">
           {isLocal ? (
             <Store className="w-10 h-10 text-green-600 p-1" />
           ) : isFarmer ? (
             <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
               <span className="text-green-600 font-bold text-xs">🚜</span>
             </div>
           ) : (
             <img src={logo} alt={`${product.store} logo`} className="w-10 h-10 object-contain"/>
           )}
           <div className="flex-1">
            <CardTitle className="text-lg leading-tight">{product.product_name}</CardTitle>
            <div className="flex items-center gap-2 mt-1">
              <p className="text-sm font-semibold text-gray-600">{product.store}</p>
              {product.location && (
                <Badge variant="outline" className="text-xs">
                  <MapPin className="w-3 h-3 mr-1" />
                  {product.location}
                </Badge>
              )}
              {isFarmer && product.farm_name && (
                <Badge variant="secondary" className="text-xs">
                  {product.farm_name}
                </Badge>
              )}
            </div>
           </div>
        </CardHeader>
        <CardContent className="pb-4">
          <div className="flex items-center justify-between">
            <p className="text-3xl font-bold text-gray-800">
              ₹{displayPrice}
              {product.unit && <span className="text-sm text-gray-500 ml-1">/{product.unit}</span>}
            </p>
            {!isLocal && product.availability && (
              <div className="flex items-center gap-1">
                {isAvailable ? (
                  <>
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span className="text-xs text-green-600">Available</span>
                  </>
                ) : (
                  <>
                  <XCircle className="w-4 h-4 text-red-500" />
                  <span className="text-xs text-red-600">Not Available</span>
                  </>
                )}
              </div>
            )}
          </div>
          {isFarmer && product.contact_info && (
            <p className="text-xs text-gray-500 mt-2">Contact: {product.contact_info}</p>
          )}
        </CardContent>
        {!isLocal && !isFarmer && product.url && (
            <CardFooter className="bg-gray-50 p-3">
                <a
                    href={product.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800 font-medium"
                >
                    Visit Store <ExternalLink className="w-4 h-4" />
                </a>
            </CardFooter>
        )}
      </Card>
    </motion.div>
  );
};

const LoadingSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array(3).fill(0).map((_, i) => (
            <Card key={i} className="p-4 space-y-3">
                <div className="flex items-center gap-4">
                    <Skeleton className="w-12 h-12 rounded-lg" />
                    <div className="flex-1 space-y-2">
                        <Skeleton className="h-5 w-3/4" />
                        <Skeleton className="h-4 w-1/4" />
                    </div>
                </div>
                <Skeleton className="h-8 w-20" />
            </Card>
        ))}
    </div>
);

const EmptyState = ({ query, location }) => {
    if (query) {
        return (
            <div className="text-center py-16 px-6 bg-gray-100 rounded-lg">
                <ShoppingBasket className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-4 text-lg font-medium text-gray-900">
                  No online results found for "{query}"
                  {location && ` in ${location}`}
                </h3>
                <p className="mt-1 text-sm text-gray-500">The item might be out of stock or unavailable online in your area.</p>
            </div>
        );
    }
    return null; // Don't show empty state if there's no query
};

export default function ResultsDisplay({ results, isLoading, query, location, initialLocalPrice, itemImageUrl }) {
  const [localPrice, setLocalPrice] = useState(null);
  const [farmerPrices, setFarmerPrices] = useState([]);

  useEffect(() => {
    setLocalPrice(initialLocalPrice);
  }, [initialLocalPrice, query]);

  useEffect(() => {
    // This assumes `FarmerPrice` is an object available in scope
    // with a `list()` method that returns a Promise of farmer prices.
    // In a real application, you'd likely import this from a service layer.
    if (query && typeof FarmerPrice !== 'undefined' && FarmerPrice.list) {
      FarmerPrice.list().then(prices => {
        const relevantPrices = prices.filter(price =>
          price.item_name.toLowerCase().includes(query.toLowerCase()) ||
          query.toLowerCase().includes(price.item_name.toLowerCase())
        );
        setFarmerPrices(relevantPrices);
      }).catch(e => console.error("Failed to fetch farmer prices:", e));
    } else {
        setFarmerPrices([]); // Clear farmer prices if query is empty or FarmerPrice not available
    }
  }, [query]);

  const allResults = [...results];
  
  // Add local market price
  if (localPrice !== null) {
      allResults.push({
          product_name: query,
          price: localPrice,
          store: 'Local Market',
          location: location,
      });
  }

  // Add farmer prices
  farmerPrices.forEach(fp => {
    allResults.push({
      product_name: fp.item_name,
      price: fp.price,
      unit: fp.unit,
      store: 'Direct from Farm',
      location: fp.location,
      farm_name: fp.farm_name,
      contact_info: fp.contact_info,
      availability: fp.availability
    });
  });

  const sortedResults = allResults.sort((a, b) => a.price - b.price);

  return (
    <div className="mt-8">
      <div className="flex flex-col md:flex-row gap-6 items-start mb-6">
        {itemImageUrl ? (
          <img src={itemImageUrl} alt={query} className="w-32 h-32 object-cover rounded-lg shadow-md" />
        ) : (
          isLoading && <Skeleton className="w-32 h-32 rounded-lg" />
        )}
        <div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            Comparison for "{query}"
            {location && <span className="text-orange-600"> in {location}</span>}
          </h2>
          <p className="text-gray-600">Comparing online prices with your local market.</p>
        </div>
      </div>
        
        {isLoading && <LoadingSkeleton />}
        
        {!isLoading && results.length === 0 && <EmptyState query={query} location={location} />}

        {!isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <AnimatePresence>
                  {sortedResults.map((product, index) => (
                      <ResultCard key={`${product.store}-${product.product_name}-${index}`} product={product} index={index} />
                  ))}
              </AnimatePresence>
              {query && !isLoading && !initialLocalPrice && (
                <LocalPriceInputCard 
                  onSave={setLocalPrice} 
                  initialPrice={localPrice}
                  location={location}
                />
              )}
          </div>
        )}
    </div>
  );
}
