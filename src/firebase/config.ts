/**
 * Configuração pública do Firebase (estes valores ficam no navegador por definição;
 * a segurança vem das regras do Firestore). Pode ser trocada por variáveis de ambiente.
 */
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? 'AIzaSyAg2xddBDdAELQF2Wy0LQQq0QcbvlhZvUA',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? 'studio-7316749743-639ed.firebaseapp.com',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? 'studio-7316749743-639ed',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? '1:900254028015:web:e0a462a05f0a0c6501cb1a',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '900254028015',
};
