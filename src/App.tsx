import { Route, Routes } from 'react-router-dom'
import AmbientBackground from './components/AmbientBackground'
import About from './screens/About'
import ChooseView from './screens/ChooseView'
import CustomerView from './screens/CustomerView'
import GameLibrary from './screens/GameLibrary'
import BankView from './screens/bank/BankView'

/**
 * Sidor (varje skärm sköter sin egen in-animation, så korten kan "bli" nästa skärm utan blink):
 *  /               Välj vy
 *  /om             Om ÅKE
 *  /kund           Kundvy i telefonram (steg 3)
 *  /spelbibliotek  Dold sida för att testa spel (steg 3)
 *  /bank           Bankvy (steg 4)
 */
export default function App() {
  return (
    <>
      <AmbientBackground />
      <Routes>
        <Route path="/" element={<ChooseView />} />
        <Route path="/om" element={<About />} />
        <Route path="/kund" element={<CustomerView />} />
        <Route path="/spelbibliotek" element={<GameLibrary />} />
        <Route path="/bank" element={<BankView />} />
        <Route path="*" element={<ChooseView />} />
      </Routes>
    </>
  )
}
