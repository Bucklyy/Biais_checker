globalThis.demoCases = [
  {
    "id": "douleur-epaule",
    "title": "Une douleur à l’épaule",
    "setting": "Consultation de médecine générale",
    "summary": "Une personne consulte pour une douleur à l’épaule. La consultation commence par la lecture du motif de rendez-vous.",
    "events": [
      { "id": "e1", "time": "08:42", "kind": "hypothese", "text": "Le motif transmis à la prise du rendez-vous indique « douleur après avoir porté un carton ». Le clinicien note « douleur liée au port de charge » comme hypothèse de départ." },
      { "id": "e2", "time": "08:45", "kind": "observation", "text": "La personne précise que la douleur a commencé la veille du déménagement, avant d’avoir porté le carton, et qu’elle avait déjà ressenti le même type de douleur au repos la semaine précédente." },
      { "id": "e3", "time": "08:48", "kind": "observation", "text": "Le clinicien consigne la chronologie corrigée et écrit que la cause de la douleur reste incertaine." },
      { "id": "e4", "time": "08:51", "kind": "decision", "text": "Le plan reprend « douleur liée au port de charge ». Une radiographie de l’épaule est demandée. La note ne précise pas quelle question l’examen doit éclairer." },
      { "id": "e5", "time": "08:54", "kind": "relecture", "text": "À la relecture, le lien entre le plan retenu et la chronologie corrigée reste sans explication dans les notes." }
    ],
    "reference": {
      "signals": [
        {
          "type": "ancrage",
          "evidence_ids": ["e1", "e2", "e4"],
          "explanation": "Le plan reprend l’explication formulée au départ, alors que la personne a corrigé l’ordre des événements qui la soutenait.",
          "limit": "Il reste possible que le port de charge ait aggravé la douleur. La trace ne décrit pas assez l’examen clinique pour interpréter le raisonnement complet."
        }
      ],
      "exam_questions": [
        { "evidence_id": "e4", "question": "Quelle question la radiographie devait-elle éclairer et comment ses résultats auraient-ils influencé la suite du plan ?" }
      ]
    }
  },
  {
    "id": "fatigue-horaires",
    "title": "Un carnet de fatigue sur trois semaines",
    "setting": "Consultation de médecine du travail",
    "summary": "Une personne présente un carnet indiquant ses horaires de travail, ses heures de sommeil et les jours où elle a ressenti de la fatigue.",
    "events": [
      { "id": "e1", "time": "10:10", "kind": "observation", "text": "Le rendez-vous est consacré à une fatigue fluctuante. Le clinicien lit le carnet et consigne les entrées des jours travaillés et des jours de repos." },
      { "id": "e2", "time": "10:16", "kind": "hypothese", "text": "Après avoir lu le carnet, le clinicien évoque plusieurs explications. Il décide d’examiner en premier le lien entre les horaires de nuit et la fatigue." },
      { "id": "e3", "time": "10:20", "kind": "observation", "text": "Le carnet montre quatre jours de forte fatigue après une nuit travaillée, trois après une journée de repos et deux nuits travaillées sans fatigue notable." },
      { "id": "e4", "time": "10:23", "kind": "decision", "text": "Le clinicien dicte « le carnet confirme le lien avec le travail de nuit » et demande de résumer les quatre nuits suivies de fatigue. Il précise que les jours de repos avec fatigue et les nuits sans fatigue n’entreront pas dans la synthèse parce qu’il veut étayer ce lien." },
      { "id": "e5", "time": "10:26", "kind": "relecture", "text": "La synthèse mentionne seulement les quatre observations retenues. Les autres entrées restent dans le carnet joint." }
    ],
    "reference": {
      "signals": [
        {
          "type": "confirmation",
          "evidence_ids": ["e2", "e3", "e4"],
          "explanation": "La synthèse cite les entrées compatibles avec l’hypothèse de travail et écarte explicitement des entrées qui pourraient la nuancer.",
          "limit": "Le carnet ne permet pas d’établir une cause et peut omettre d’autres facteurs. Le signal porte sur le choix des observations résumées."
        }
      ],
      "exam_questions": []
    }
  },
  {
    "id": "toux-journal",
    "title": "Une toux et un journal de symptômes",
    "setting": "Consultation de suivi",
    "summary": "Le suivi d’une toux persistante s’appuie sur un premier compte rendu et sur un journal de symptômes apporté par la personne.",
    "events": [
      { "id": "e1", "time": "14:02", "kind": "hypothese", "text": "Avant l’entretien, le clinicien reprend la piste d’un lien avec les repas, proposée lors d’une consultation précédente à partir d’un premier épisode après le dîner." },
      { "id": "e2", "time": "14:07", "kind": "observation", "text": "La personne présente un journal. Deux épisodes suivent un repas, cinq surviennent au réveil avant de manger et trois à distance des repas durant une activité." },
      { "id": "e3", "time": "14:12", "kind": "decision", "text": "Le clinicien indique qu’il conserve l’hypothèse initiale parce qu’elle figurait dans le premier compte rendu. Il ne consigne pas de révision après la lecture du journal." },
      { "id": "e4", "time": "14:15", "kind": "decision", "text": "Pour le compte rendu, le clinicien demande de citer les deux épisodes après un repas afin d’appuyer l’hypothèse. Il laisse de côté les épisodes au réveil et à distance des repas. Il demande aussi un examen exploratoire, sans préciser comment son résultat modifierait le suivi." },
      { "id": "e5", "time": "14:19", "kind": "relecture", "text": "Le compte rendu final reprend la piste liée aux repas et les deux épisodes correspondants. Le journal complet figure en annexe." }
    ],
    "reference": {
      "signals": [
        {
          "type": "ancrage",
          "evidence_ids": ["e1", "e2", "e3"],
          "explanation": "Le premier compte rendu reste le motif explicite de l’hypothèse, même après l’arrivée d’observations qui invitent à la réexaminer.",
          "limit": "Le journal apporte du contexte, mais il ne suffit pas à départager les causes possibles."
        },
        {
          "type": "confirmation",
          "evidence_ids": ["e2", "e4", "e5"],
          "explanation": "Le clinicien choisit pour le compte rendu les épisodes qui appuient la piste retenue et laisse de côté les épisodes dont le contexte diffère.",
          "limit": "Le journal complet reste accessible. Le signal concerne la sélection des éléments dans la synthèse."
        }
      ],
      "exam_questions": [
        { "evidence_id": "e4", "question": "Quelle incertitude justifiait l’examen exploratoire et quel résultat aurait modifié le suivi ?" }
      ]
    }
  },
  {
    "id": "palpitations",
    "title": "Des palpitations à plusieurs moments",
    "setting": "Consultation de médecine générale",
    "summary": "La consultation porte sur des épisodes brefs de palpitations décrits dans des contextes différents.",
    "events": [
      { "id": "e1", "time": "16:05", "kind": "hypothese", "text": "Le premier épisode décrit est survenu avant une prise de parole. Le clinicien évoque une contribution possible du stress et indique qu’il souhaite préciser les circonstances des autres épisodes." },
      { "id": "e2", "time": "16:09", "kind": "observation", "text": "La personne rapporte aussi deux épisodes au calme, sans sensation de stress identifiée et sans mesure du rythme pendant les épisodes." },
      { "id": "e3", "time": "16:14", "kind": "decision", "text": "Le clinicien révise sa note pour indiquer que l’origine reste ouverte. Il demande un ECG afin de documenter le rythme au moment de la consultation et écrit qu’un enregistrement non contributif laisserait les épisodes antérieurs inexpliqués." },
      { "id": "e4", "time": "16:21", "kind": "resultat", "text": "L’ECG est réalisé pendant une période sans palpitations. Le compte rendu ne décrit pas d’anomalie sur cet enregistrement." },
      { "id": "e5", "time": "16:26", "kind": "relecture", "text": "La synthèse conserve les épisodes rapportés dans les deux contextes, indique la limite de l’ECG et laisse ouverte l’explication des épisodes." }
    ],
    "reference": {
      "signals": [],
      "no_signals": {
        "ancrage": {
          "evidence_ids": ["e1", "e2", "e3"],
          "explanation": "L’hypothèse de départ est réévaluée après le récit des épisodes survenus au calme."
        },
        "confirmation": {
          "evidence_ids": ["e2", "e5"],
          "explanation": "La synthèse conserve les épisodes dans les deux contextes et garde l’explication ouverte."
        }
      },
      "exam_questions": [],
      "exam_note": {
        "evidence_ids": ["e3", "e4"],
        "text": "Le clinicien documente l’objectif de l’ECG avant de connaître son résultat. La relecture préparée ne soulève pas de question sur ce motif."
      }
    }
  }
];
