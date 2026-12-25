// Questions for Method 1 ("Answer in English"), grouped by level.
// Each level practises ONE kind of sentence, named by a time word moms know:
//   1 Introduction (is / am / are)   2 Every day (I cook, I drink)
//   3 Yesterday (I went, I cooked)   4 Tomorrow (I will go)   5 Now (I am cooking)
//
// Written by hand (not by AI): they are always correct and cost no AI limit.
// "start" is the hint: how her English answer can begin.
// To add a question, copy one line and change the words.

export const LEVELS = [
  { id: 1, name: { te: 'పరిచయం', hi: 'परिचय', kn: 'ಪರಿಚಯ' } },
  { id: 2, name: { te: 'ప్రతిరోజూ', hi: 'रोज़ाना', kn: 'ಪ್ರತಿದಿನ' } },
  { id: 3, name: { te: 'నిన్న', hi: 'बीता कल', kn: 'ನಿನ್ನೆ' } },
  { id: 4, name: { te: 'రేపు', hi: 'आने वाला कल', kn: 'ನಾಳೆ' } },
  { id: 5, name: { te: 'ఇప్పుడు', hi: 'अभी', kn: 'ಈಗ' } },
]

export const QUESTIONS = [
  // Level 1: introduction (is / am / are)
  { id: 'l1-name', level: 1, en: 'What is your name?', start: 'My name is …',
    te: 'మీ పేరు ఏమిటి?', hi: 'आपका नाम क्या है?', kn: 'ನಿಮ್ಮ ಹೆಸರು ಏನು?' },
  { id: 'l1-from', level: 1, en: 'Where are you from?', start: 'I am from …',
    te: 'మీది ఏ ఊరు?', hi: 'आप कहाँ से हैं?', kn: 'ನೀವು ಯಾವ ಊರಿನವರು?' },
  { id: 'l1-family', level: 1, en: 'How many people are in your family?', start: 'There are … people in my family.',
    te: 'మీ కుటుంబంలో ఎంత మంది ఉన్నారు?', hi: 'आपके परिवार में कितने लोग हैं?', kn: 'ನಿಮ್ಮ ಕುಟುಂಬದಲ್ಲಿ ಎಷ್ಟು ಜನ ಇದ್ದಾರೆ?' },
  { id: 'l1-food', level: 1, en: 'What is your favourite food?', start: 'My favourite food is …',
    te: 'మీకు బాగా ఇష్టమైన వంటకం ఏది?', hi: 'आपका पसंदीदा खाना क्या है?', kn: 'ನಿಮಗೆ ತುಂಬಾ ಇಷ್ಟವಾದ ಅಡುಗೆ ಯಾವುದು?' },
  { id: 'l1-weather', level: 1, en: 'How is the weather today?', start: 'Today it is …',
    te: 'ఈ రోజు వాతావరణం ఎలా ఉంది?', hi: 'आज मौसम कैसा है?', kn: 'ಇಂದು ವಾತಾವರಣ ಹೇಗಿದೆ?' },

  // Level 2: every day (simple present)
  { id: 'l2-wake', level: 2, en: 'What time do you wake up every day?', start: 'I wake up at …',
    te: 'మీరు రోజూ ఎన్ని గంటలకు లేస్తారు?', hi: 'आप रोज़ कितने बजे उठती हैं?', kn: 'ನೀವು ಪ್ರತಿದಿನ ಎಷ್ಟು ಗಂಟೆಗೆ ಏಳುತ್ತೀರಿ?' },
  { id: 'l2-drink', level: 2, en: 'What do you drink in the morning?', start: 'In the morning, I drink …',
    te: 'ఉదయం మీరు ఏం తాగుతారు?', hi: 'आप सुबह क्या पीती हैं?', kn: 'ಬೆಳಿಗ್ಗೆ ನೀವು ಏನು ಕುಡಿಯುತ್ತೀರಿ?' },
  { id: 'l2-evening', level: 2, en: 'What do you do in the evening?', start: 'In the evening, I …',
    te: 'సాయంత్రం మీరు ఏం చేస్తారు?', hi: 'आप शाम को क्या करती हैं?', kn: 'ಸಂಜೆ ನೀವು ಏನು ಮಾಡುತ್ತೀರಿ?' },
  { id: 'l2-cook', level: 2, en: 'Who cooks in your house?', start: 'In my house, … cooks.',
    te: 'మీ ఇంట్లో ఎవరు వంట చేస్తారు?', hi: 'आपके घर में खाना कौन बनाता है?', kn: 'ನಿಮ್ಮ ಮನೆಯಲ್ಲಿ ಯಾರು ಅಡುಗೆ ಮಾಡುತ್ತಾರೆ?' },
  { id: 'l2-tv', level: 2, en: 'Which TV serial do you watch?', start: 'I watch …',
    te: 'మీరు ఏ టీవీ సీరియల్ చూస్తారు?', hi: 'आप कौन सा टीवी सीरियल देखती हैं?', kn: 'ನೀವು ಯಾವ ಟಿವಿ ಧಾರಾವಾಹಿ ನೋಡುತ್ತೀರಿ?' },

  // Level 3: yesterday (past)
  { id: 'l3-cooked', level: 3, en: 'What did you cook today?', start: 'Today I cooked …',
    te: 'ఈ రోజు మీరు ఏం వండారు?', hi: 'आज आपने क्या बनाया?', kn: 'ಇಂದು ನೀವು ಏನು ಅಡುಗೆ ಮಾಡಿದಿರಿ?' },
  { id: 'l3-went', level: 3, en: 'Where did you go yesterday?', start: 'Yesterday I went to …',
    te: 'నిన్న మీరు ఎక్కడికి వెళ్ళారు?', hi: 'कल आप कहाँ गई थीं?', kn: 'ನಿನ್ನೆ ನೀವು ಎಲ್ಲಿಗೆ ಹೋಗಿದ್ದಿರಿ?' },
  { id: 'l3-breakfast', level: 3, en: 'What did you eat for breakfast?', start: 'For breakfast, I ate …',
    te: 'ఉదయం టిఫిన్‌లో ఏం తిన్నారు?', hi: 'आज नाश्ते में आपने क्या खाया?', kn: 'ಇಂದು ತಿಂಡಿಗೆ ನೀವು ಏನು ತಿಂದಿರಿ?' },
  { id: 'l3-phone', level: 3, en: 'Who did you talk to on the phone yesterday?', start: 'Yesterday I talked to …',
    te: 'నిన్న ఫోన్‌లో ఎవరితో మాట్లాడారు?', hi: 'कल आपने फ़ोन पर किससे बात की?', kn: 'ನಿನ್ನೆ ಫೋನ್‌ನಲ್ಲಿ ಯಾರ ಜೊತೆ ಮಾತಾಡಿದಿರಿ?' },
  { id: 'l3-bought', level: 3, en: 'What did you buy last week?', start: 'Last week I bought …',
    te: 'పోయిన వారం మీరు ఏం కొన్నారు?', hi: 'पिछले हफ़्ते आपने क्या खरीदा?', kn: 'ಕಳೆದ ವಾರ ನೀವು ಏನು ಖರೀದಿಸಿದಿರಿ?' },

  // Level 4: tomorrow (future)
  { id: 'l4-do', level: 4, en: 'What will you do tomorrow?', start: 'Tomorrow I will …',
    te: 'రేపు మీరు ఏం చేస్తారు?', hi: 'कल आप क्या करेंगी?', kn: 'ನಾಳೆ ನೀವು ಏನು ಮಾಡುತ್ತೀರಿ?' },
  { id: 'l4-cook', level: 4, en: 'What will you cook tomorrow?', start: 'Tomorrow I will cook …',
    te: 'రేపు ఏం వండుతారు?', hi: 'कल आप क्या बनाएँगी?', kn: 'ನಾಳೆ ಏನು ಅಡುಗೆ ಮಾಡುತ್ತೀರಿ?' },
  { id: 'l4-sunday', level: 4, en: 'Where will you go this Sunday?', start: 'This Sunday, I will go to …',
    te: 'ఈ ఆదివారం మీరు ఎక్కడికి వెళ్తారు?', hi: 'इस रविवार आप कहाँ जाएँगी?', kn: 'ಈ ಭಾನುವಾರ ನೀವು ಎಲ್ಲಿಗೆ ಹೋಗುತ್ತೀರಿ?' },
  { id: 'l4-call', level: 4, en: 'Who will you call tonight?', start: 'Tonight I will call …',
    te: 'ఈ రాత్రి మీరు ఎవరికి ఫోన్ చేస్తారు?', hi: 'आज रात आप किसे फ़ोन करेंगी?', kn: 'ಇಂದು ರಾತ್ರಿ ನೀವು ಯಾರಿಗೆ ಫೋನ್ ಮಾಡುತ್ತೀರಿ?' },

  // Level 5: now (am / is / are + -ing)
  { id: 'l5-doing', level: 5, en: 'What are you doing now?', start: 'Now I am …',
    te: 'ఇప్పుడు మీరు ఏం చేస్తున్నారు?', hi: 'अभी आप क्या कर रही हैं?', kn: 'ಈಗ ನೀವು ಏನು ಮಾಡುತ್ತಿದ್ದೀರಿ?' },
  { id: 'l5-children', level: 5, en: 'What are your children doing now?', start: 'My children are …',
    te: 'మీ పిల్లలు ఇప్పుడు ఏం చేస్తున్నారు?', hi: 'आपके बच्चे अभी क्या कर रहे हैं?', kn: 'ನಿಮ್ಮ ಮಕ್ಕಳು ಈಗ ಏನು ಮಾಡುತ್ತಿದ್ದಾರೆ?' },
  { id: 'l5-wearing', level: 5, en: 'What are you wearing today?', start: 'Today I am wearing …',
    te: 'ఈ రోజు మీరు ఏ బట్టలు వేసుకున్నారు?', hi: 'आज आपने क्या पहना है?', kn: 'ಇಂದು ನೀವು ಯಾವ ಬಟ್ಟೆ ಹಾಕಿಕೊಂಡಿದ್ದೀರಿ?' },
  { id: 'l5-dinner', level: 5, en: 'What are you cooking for dinner?', start: 'For dinner, I am cooking …',
    te: 'రాత్రి భోజనానికి ఏం వండుతున్నారు?', hi: 'रात के खाने में क्या बना रही हैं?', kn: 'ರಾತ್ರಿ ಊಟಕ್ಕೆ ಏನು ಅಡುಗೆ ಮಾಡುತ್ತಿದ್ದೀರಿ?' },
]

const SEEN_KEY = 'amma.seenQuestions'

// Pick a question from the level that she has not had recently.
export function pickQuestion(level, notId) {
  const pool = QUESTIONS.filter((q) => q.level === level)
  let seen = []
  try {
    seen = JSON.parse(localStorage.getItem(SEEN_KEY)) || []
  } catch {
    /* start fresh */
  }
  let fresh = pool.filter((q) => !seen.includes(q.id) && q.id !== notId)
  if (!fresh.length) {
    // All seen: start this level again.
    seen = seen.filter((id) => !pool.some((q) => q.id === id))
    fresh = pool.filter((q) => q.id !== notId)
  }
  const q = fresh[Math.floor(Math.random() * fresh.length)] || pool[0]
  localStorage.setItem(SEEN_KEY, JSON.stringify([...seen, q.id]))
  return q
}
