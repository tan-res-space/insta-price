import { createClient } from '@base44/sdk';
// import { getAccessToken } from '@base44/sdk/utils/auth-utils';

// Create a client with authentication required
export const base44 = createClient({
  appId: "68d1a5c3a0ec2e14180dda9a", 
  requiresAuth: true // Ensure authentication is required for all operations
});
