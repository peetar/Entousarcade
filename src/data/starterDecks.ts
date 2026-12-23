import { QuestionDeck } from "@/types";

export const STARTER_DECKS: QuestionDeck[] = [
  {
    id: "deck-quick-test",
    code: "YES-000",
    title: "Quick Test (All Yes)",
    description:
      "Fast testing deck where every multiple-choice option is 'Yes' and every answer is always correct!",
    subject: "Testing",
    wrongAnswerRule: "skip_turn",
    isPractice: true,
    isBuiltIn: true,
    createdBy: "Entous Arcade",
    createdAt: "2026-01-01T00:00:00Z",
    questions: [
      {
        id: "qt-1",
        prompt: "Ready to take your turn? (Test Question — all answers work!)",
        type: "multiple_choice",
        options: ["Yes", "Yes", "Yes", "Yes"],
        correctIndices: [0, 1, 2, 3],
        explanation: "Awesome! Every 'Yes' is correct in Quick Test mode.",
        subject: "General",
      },
      {
        id: "qt-2",
        prompt: "Keep playing? (Test Question)",
        type: "multiple_choice",
        options: ["Yes", "Yes", "Yes", "Yes"],
        correctIndices: [0, 1, 2, 3],
        explanation: "Right on!",
        subject: "General",
      },
      {
        id: "qt-3",
        prompt: "Unlock this turn? (Test Question)",
        type: "multiple_choice",
        options: ["Yes", "Yes", "Yes", "Yes"],
        correctIndices: [0, 1, 2, 3],
        explanation: "Unlocked!",
        subject: "General",
      },
    ],
  },
  {
    id: "deck-cusd-ela-6",
    code: "ELA-601",
    title: "6th Grade ELA: Figurative Language, Roots & Story Craft",
    description:
      "Aligned to 6th Grade California / CUSD ELA standards: figurative language, Greek & Latin roots, plot, theme, and point of view.",
    subject: "ELA",
    wrongAnswerRule: "retry",
    isPractice: true,
    isBuiltIn: true,
    createdBy: "Mr. Entous",
    createdAt: "2026-01-02T00:00:00Z",
    questions: [
      {
        id: "ela-1",
        prompt:
          'Which figurative language device is used in: "The ancient oak tree stretched its tired arms toward the sky"?',
        type: "multiple_choice",
        options: ["Simile", "Personification", "Hyperbole", "Alliteration"],
        correctIndices: [1],
        hint: "Notice that a tree is given human traits ('tired arms').",
        explanation:
          "Personification gives human qualities or actions to non-human things.",
        subject: "ELA",
      },
      {
        id: "ela-2",
        prompt: 'What does the Greek root "chron" (as in chronological or chronicle) mean?',
        type: "multiple_choice",
        options: ["Water", "Time", "Earth", "Write"],
        correctIndices: [1],
        hint: "Think about putting events in chronological order.",
        explanation:
          'The Greek root "chron" means time — chronological order arranges events by time.',
        subject: "ELA",
      },
      {
        id: "ela-3",
        prompt:
          "In a story's plot diagram, what is the turning point of highest tension called?",
        type: "multiple_choice",
        options: ["Exposition", "Rising Action", "Climax", "Resolution"],
        correctIndices: [2],
        hint: "It sits right at the peak of the plot mountain.",
        explanation:
          "The climax is the moment of greatest tension where the main conflict reaches a turning point.",
        subject: "ELA",
      },
      {
        id: "ela-4",
        prompt:
          'A narrator uses "he," "she," and "they" and knows the thoughts and feelings of ALL characters. Which point of view is this?',
        type: "multiple_choice",
        options: [
          "First-person",
          "Second-person",
          "Third-person limited",
          "Third-person omniscient",
        ],
        correctIndices: [3],
        hint: '"Omni-" means all.',
        explanation:
          "Third-person omniscient narrators are all-knowing and can share any character's inner thoughts.",
        subject: "ELA",
      },
      {
        id: "ela-5",
        prompt: 'What is the difference between a topic and a theme in a story?',
        type: "multiple_choice",
        options: [
          "A topic is one or two words; a theme is a complete message or lesson about life.",
          "A theme is only for nonfiction; a topic is only for fiction.",
          "A topic is always the main character's name.",
          "There is no difference.",
        ],
        correctIndices: [0],
        hint: 'Example: "friendship" vs. "True friends stand by you in tough times."',
        explanation:
          "A topic is the general subject, while a theme expresses the author's deeper message or insight.",
        subject: "ELA",
      },
      {
        id: "ela-6",
        prompt:
          'Which sentence contains a metaphor (a direct comparison WITHOUT "like" or "as")?',
        type: "multiple_choice",
        options: [
          "Her backpack was as heavy as a boulder.",
          "The classroom was a buzzing beehive before the bell.",
          "He ran like a cheetah across the field.",
          "The wind whispered softly through the pines.",
        ],
        correctIndices: [1],
        hint: "Look for a comparison that says one thing IS another.",
        explanation:
          '"The classroom was a buzzing beehive" directly compares the classroom to a beehive without using like or as.',
        subject: "ELA",
      },
      {
        id: "ela-7",
        prompt: 'What does the Latin root "scrib / script" (as in inscription or manuscript) mean?',
        type: "multiple_choice",
        options: ["To see", "To speak", "To write", "To carry"],
        correctIndices: [2],
        hint: "Think of a scribe in ancient Mesopotamia or Egypt.",
        explanation: 'The Latin root "scrib/script" means to write.',
        subject: "ELA",
      },
      {
        id: "ela-8",
        prompt:
          "When citing textual evidence in an essay, why should you explain the quote in your own words afterward?",
        type: "multiple_choice",
        options: [
          "To make the essay look longer",
          "To connect the evidence back to your claim and show how it proves your point",
          "Because quotes are never allowed to end a sentence",
          "To replace the thesis statement",
        ],
        correctIndices: [1],
        hint: "Think about the C-E-R (Claim, Evidence, Reasoning) structure!",
        explanation:
          "Reasoning explains how your chosen textual evidence supports your claim.",
        subject: "ELA",
      },
      {
        id: "ela-9",
        prompt: 'True or False: "I have told you a million times to pack your charger!" is an example of hyperbole.',
        type: "true_false",
        options: ["True", "False"],
        correctIndices: [0],
        hint: "Is the speaker literally exaggerating for emphasis?",
        explanation:
          "True! Hyperbole is an extreme exaggeration used for emphasis or humor.",
        subject: "ELA",
      },
      {
        id: "ela-10",
        prompt: "Which word is an antonym for 'benevolent'?",
        type: "multiple_choice",
        options: ["Kind", "Generous", "Cruel", "Helpful"],
        correctIndices: [2],
        hint: 'The root "bene-" means good or well.',
        explanation:
          "Benevolent means kind and well-meaning, so cruel is its antonym.",
        subject: "ELA",
      },
    ],
  },
  {
    id: "deck-cusd-ss-6",
    code: "ANC-602",
    title: "6th Grade Social Studies: Ancient Civilizations",
    description:
      "Aligned to 6th Grade California / CUSD Social Studies: Mesopotamia, Ancient Egypt, India, China, Greece, and Rome.",
    subject: "Social Studies",
    wrongAnswerRule: "skip_turn",
    isPractice: true,
    isBuiltIn: true,
    createdBy: "Mr. Entous",
    createdAt: "2026-01-03T00:00:00Z",
    questions: [
      {
        id: "ss-1",
        prompt:
          "Which two rivers surrounded Mesopotamia, the 'Land Between the Rivers'?",
        type: "multiple_choice",
        options: [
          "Nile and Congo",
          "Tigris and Euphrates",
          "Indus and Ganges",
          "Yellow and Yangtze",
        ],
        correctIndices: [1],
        hint: "Both rivers flow through modern-day Iraq in the Fertile Crescent.",
        explanation:
          "Mesopotamia developed between the Tigris and Euphrates rivers.",
        subject: "Social Studies",
      },
      {
        id: "ss-2",
        prompt:
          "What was the wedge-shaped writing system invented by the Sumerians in Mesopotamia?",
        type: "multiple_choice",
        options: ["Hieroglyphics", "Cuneiform", "Sanskrit", "Calligraphy"],
        correctIndices: [1],
        hint: "Scribes pressed a reed stylus into soft clay tablets.",
        explanation:
          "Cuneiform (from Latin for 'wedge-shaped') was one of the world's earliest writing systems.",
        subject: "Social Studies",
      },
      {
        id: "ss-3",
        prompt:
          "Why was the annual flooding of the Nile River so important to Ancient Egypt?",
        type: "multiple_choice",
        options: [
          "It deposited rich, fertile silt along the riverbanks for farming.",
          "It froze the desert during winter.",
          "It washed away all the pyramids.",
          "It created salt mines in the Sahara.",
        ],
        correctIndices: [0],
        hint: "Egyptians called the fertile riverbank soil the 'Black Land.'",
        explanation:
          "Predictable Nile floods left behind nutrient-rich silt that allowed Egyptian agriculture to thrive.",
        subject: "Social Studies",
      },
      {
        id: "ss-4",
        prompt:
          "Which Babylonian king is famous for creating one of the earliest written codes of laws?",
        type: "multiple_choice",
        options: ["Tutankhamun", "Hammurabi", "Ashoka", "Julius Caesar"],
        correctIndices: [1],
        hint: "His laws were carved onto a tall stone stele.",
        explanation:
          "Hammurabi's Code established 282 written laws across the Babylonian Empire.",
        subject: "Social Studies",
      },
      {
        id: "ss-5",
        prompt:
          "What major trade network connected Han Dynasty China to Central Asia, India, and the Roman Empire?",
        type: "multiple_choice",
        options: [
          "The Amber Highway",
          "The Silk Road",
          "The Royal Canal",
          "The Spice Strait",
        ],
        correctIndices: [1],
        hint: "Named after China's most prized luxury fabric.",
        explanation:
          "The Silk Road carried silk, paper, spices, glass, and ideas across Eurasia.",
        subject: "Social Studies",
      },
      {
        id: "ss-6",
        prompt:
          "Which Ancient Greek city-state is known as the birthplace of direct democracy?",
        type: "multiple_choice",
        options: ["Sparta", "Athens", "Troy", "Corinth"],
        correctIndices: [1],
        hint: "Citizens gathered at the Assembly to debate and vote on laws.",
        explanation:
          "Athens developed direct democracy where eligible citizens voted directly on laws and policies.",
        subject: "Social Studies",
      },
      {
        id: "ss-7",
        prompt:
          "In the Ancient Roman Republic, what were the two main social classes of citizens?",
        type: "multiple_choice",
        options: [
          "Pharaohs and Scribes",
          "Patricians and Plebeians",
          "Samurai and Shoguns",
          "Lords and Serfs",
        ],
        correctIndices: [1],
        hint: "One was the wealthy landowning class; the other was the commoners.",
        explanation:
          "Patricians were wealthy aristocrats, while Plebeians were common citizens who fought for political rights like the Twelve Tables.",
        subject: "Social Studies",
      },
      {
        id: "ss-8",
        prompt:
          "Which major shift during the Neolithic Revolution allowed humans to build permanent settlements?",
        type: "multiple_choice",
        options: [
          "Inventing steam engines",
          "Developing agriculture and domesticating animals",
          "Sailing across the Pacific Ocean",
          "Mining iron in Antarctica",
        ],
        correctIndices: [1],
        hint: "Instead of only hunting and gathering, people started producing a food surplus.",
        explanation:
          "Farming and domesticating animals created food surpluses, letting communities settle in one place.",
        subject: "Social Studies",
      },
      {
        id: "ss-9",
        prompt:
          "What were the two major planned cities of the ancient Indus Valley Civilization?",
        type: "multiple_choice",
        options: [
          "Ur and Babylon",
          "Harappa and Mohenjo-Daro",
          "Memphis and Thebes",
          "Athens and Sparta",
        ],
        correctIndices: [1],
        hint: "They were famous for grid-patterned streets and indoor drainage systems.",
        explanation:
          "Harappa and Mohenjo-Daro had advanced urban planning, brick homes, and sewage systems.",
        subject: "Social Studies",
      },
      {
        id: "ss-10",
        prompt:
          "True or False: In Ancient China, the 'Mandate of Heaven' was the belief that a ruler's right to rule came from the gods as long as they ruled fairly.",
        type: "true_false",
        options: ["True", "False"],
        correctIndices: [0],
        hint: "The Zhou Dynasty used this idea to explain the dynastic cycle.",
        explanation:
          "True! If a dynasty became corrupt or faced major disasters, people believed it had lost the Mandate of Heaven.",
        subject: "Social Studies",
      },
    ],
  },
];
