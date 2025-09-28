import { configureStore } from '@reduxjs/toolkit';
import { persistStore, persistReducer } from 'redux-persist';
import storage from 'redux-persist/lib/storage';
import { combineReducers } from '@reduxjs/toolkit';

import candidatesSlice from './slices/candidatesSlice';
import interviewSlice from './slices/interviewSlice';
import uiSlice from './slices/uiSlice';
import timerSlice from './slices/timerSlice';

const persistConfig = {
  key: 'ai-interview-app',
  storage,
  whitelist: ['candidates', 'interview'], // Only persist candidates and interview data
};

const rootReducer = combineReducers({
  candidates: candidatesSlice,
  interview: interviewSlice,
  ui: uiSlice,
  timer: timerSlice,
});

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
        ignoredPaths: ['interview.resumeFile'],
      },
    }),
});

export const persistor = persistStore(store);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;