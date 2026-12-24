import React from 'react'
import {createRoot} from 'react-dom/client'
import Game,{gameURL,playerCode,inviteURL} from './page'
import './globals.css'
import './show.css'
import './quiz.css'
// The presenter and players must create and join rooms on the same backend.
// Forward only the six-digit room number, never credentials or preview parameters.
if(!document.documentElement.hasAttribute('data-offline') && location.origin!==new URL(gameURL).origin){
 const code=playerCode();
 location.replace(/^\d{6}$/.test(code)?inviteURL(code):gameURL);
}else{
 createRoot(document.getElementById('root')).render(<Game/>)
}
