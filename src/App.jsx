import { useLang } from './lib/LangContext.jsx'
import { useRoute } from './lib/router.js'
import LanguagePicker from './screens/LanguagePicker.jsx'
import Home from './screens/Home.jsx'
import PhoneCheck from './screens/PhoneCheck.jsx'
import Method1 from './screens/Method1.jsx'
import Method2 from './screens/Method2.jsx'

export default function App() {
  const { lang } = useLang()
  const route = useRoute()

  // The phone check works before a language is chosen (it is for the builder).
  if (route === '/check') return lang ? <PhoneCheck /> : <LanguagePicker />
  if (!lang || route === '/language') return <LanguagePicker />
  if (route === '/method/1') return <Method1 />
  if (route === '/method/2') return <Method2 />
  return <Home />
}
