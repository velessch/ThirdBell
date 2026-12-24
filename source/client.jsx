import React from 'react'
import {createRoot} from 'react-dom/client'
import Game,{gameURL} from './page'
import './globals.css'
import './show.css'
import './quiz.css'
// The presenter and players must create and join rooms on the same backend.
// Forward only the six-digit room number, never credentials or preview parameters.
if(!document.documentElement.hasAttribute('data-offline') && location.origin!==new URL(gameURL).origin){
 const params=new URLSearchParams(location.search);
 const code=params.get('join');
 const target=new URL(gameURL);
 if(/^\d{6}$/.test(code))target.searchParams.set('join',code);
 location.replace(target.href);
}else{
 createRoot(document.getElementById('root')).render(<Game/>)
}
