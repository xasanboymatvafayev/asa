
import { MenuItem } from './types';

export const DEFAULT_MENU: MenuItem[] = [
  { id: '1', name: "O'zbek Plovi", price: 45000, category: "🍲 Milliy Taomlar" },
  { id: '2', name: "Manti", price: 35000, category: "🍲 Milliy Taomlar" },
  { id: '3', name: "Lag'mon", price: 38000, category: "🍲 Milliy Taomlar" },
  { id: '4', name: "Achiq-chuchuk", price: 15000, category: "🥗 Salatlar" },
  { id: '5', name: "Sezar", price: 28000, category: "🥗 Salatlar" },
  { id: '6', name: "Coca-Cola 1L", price: 18000, category: "🍹 Ichimliklar" },
  { id: '7', name: "Ko'k Choy", price: 8000, category: "🍹 Ichimliklar" },
  { id: '8', name: "Muzqaymoq", price: 15000, category: "🍰 Desertlar" },
];

export const TABLES_COUNT = 20;

export const NOTIFICATION_SOUND = "https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3"; // Tring sound
