import {Newsreader,Inter} from 'next/font/google'
import './globals.css'
const serif=Newsreader({subsets:['latin'],variable:'--serif',display:'swap'})
const sans=Inter({subsets:['latin'],variable:'--sans',display:'swap'})
export const metadata={title:'Alder Kitchens — Perth kitchen design & renovations',description:'Kitchen design, joinery and renovations across Perth. Plan your kitchen in 3D.',manifest:'/manifest.webmanifest',icons:{icon:'/icon.svg',apple:'/icon.svg'},appleWebApp:{capable:true,title:'Alder',statusBarStyle:'black-translucent'}}
export const viewport={themeColor:'#2a1a12',viewportFit:'cover',width:'device-width',initialScale:1}
export default function Root({children}){return <html lang="en" className={`${serif.variable} ${sans.variable}`}><body>{children}</body></html>}
