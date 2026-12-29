import {U,sm,lerp} from './common.js';import {land} from './land.js';
// The year, left to right on the slider: midwinter, thaw, blossom, high summer, autumn gold, first snow, midwinter again. Both ends are the same day.
const key=K=>u=>{let i=0;while(i<K.length-2&&u>K[i+1][0])i++;const [a,x]=K[i],[b,y]=K[i+1];return lerp(x,y,sm(a,b,u));};
const Y={
 line:key([[0,-560],[.05,-560],[.125,-230],[.17,40],[.24,330],[.31,500],[.57,500],[.66,370],[.75,190],[.81,50],[.875,-250],[.93,-560],[1,-560]]),
 snow:key([[0,1],[.05,1],[.155,0],[.82,0],[.93,1],[1,1]]),
 aut:key([[0,1],[.05,0],[.55,0],[.69,1],[1,1]]),
 bare:key([[0,1],[.115,1],[.205,0],[.665,0],[.80,1],[1,1]]),
 green:key([[.10,0],[.17,1],[.25,1],[.36,0]]),
 dry:key([[0,.9],[.12,.9],[.215,0],[.56,0],[.69,1],[.85,1],[1,.9]]),
 bloom:key([[.16,0],[.205,1],[.265,1],[.32,0]]),
 flower:key([[.15,0],[.22,.8],[.30,1],[.54,1],[.65,0]]),
 flakes:key([[0,.16],[.07,.12],[.12,0],[.79,0],[.865,1],[.93,.7],[.975,.2],[1,.16]]),
 leaves:key([[.60,0],[.68,.5],[.74,1],[.83,0]]),
 petals:key([[.19,0],[.23,.6],[.28,1],[.33,0]]),
 winter:key([[0,1],[.07,.95],[.17,0],[.67,0],[.84,.75],[.93,1],[1,1]]),
 gold:key([[.55,0],[.68,1],[.80,.5],[.88,0]])};
export const year={u:.42};for(const k in Y)year[k]=Y[k](.42);
export const setYear=u=>{year.u=u;for(const k in Y)year[k]=Y[k](u);U.uSea.value.set(year.snow,year.aut,year.bare,year.green);U.uSeb.value.set(year.line,year.dry,year.bloom,year.flower);land.depth=year.snow;return year;};
// Where the season is heading: straight along the slider, except from one winter end to the other half of the year, which goes over New Year instead of running the year backwards
export const toward=(u,t)=>{let d=t-u;if(u>.86&&t<.5)d+=1;else if(u<.12&&t>.6)d-=1;return d;};
export const seasonName=u=>u<.12||u>=.86?'Winter':u<.33?'Spring':u<.58?'Summer':'Autumn';
