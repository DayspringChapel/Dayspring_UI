'use client';
import {createContext,useContext} from 'react';
export const SeasonalContext=createContext({season:null,messages:[],includeUpcomingEvents:true});
export const useSeasonalAppearance=()=>useContext(SeasonalContext);
