const PLAN = [
  {
    "id": 1,
    "day": "A",
    "name": "Puxada frontal na polia",
    "group": "Costas",
    "sets": [
      2,
      3,
      3
    ],
    "lo": 8,
    "hi": 12,
    "rest": 120,
    "restText": "120–180 s",
    "note": "Controle a descida; evite balanço.",
    "priority": "Largura dorsal"
  },
  {
    "id": 2,
    "day": "A",
    "name": "Remada baixa na polia",
    "group": "Costas",
    "sets": [
      2,
      3,
      3
    ],
    "lo": 8,
    "hi": 12,
    "rest": 120,
    "restText": "120–180 s",
    "note": "Coluna neutra; cotovelos para trás.",
    "priority": "Espessura dorsal"
  },
  {
    "id": 3,
    "day": "A",
    "name": "Remada unilateral com halter",
    "group": "Costas",
    "sets": [
      2,
      2,
      3
    ],
    "lo": 10,
    "hi": 12,
    "rest": 90,
    "restText": "90 s",
    "note": "Apoio estável; mesma carga por lado.",
    "priority": "Controle unilateral"
  },
  {
    "id": 4,
    "day": "A",
    "name": "Pulldown braços estendidos",
    "group": "Costas",
    "sets": [
      2,
      2,
      3
    ],
    "lo": 10,
    "hi": 15,
    "rest": 60,
    "restText": "60–90 s",
    "note": "Cotovelos quase fixos.",
    "priority": "Largura dorsal"
  },
  {
    "id": 5,
    "day": "A",
    "name": "Face pull",
    "group": "Ombros",
    "sets": [
      2,
      2,
      3
    ],
    "lo": 12,
    "hi": 15,
    "rest": 60,
    "restText": "60–90 s",
    "note": "Sem hiperextensão lombar.",
    "priority": "Deltoide posterior"
  },
  {
    "id": 6,
    "day": "B",
    "name": "Supino reto na máquina",
    "group": "Peito",
    "sets": [
      2,
      3,
      3
    ],
    "lo": 8,
    "hi": 12,
    "rest": 120,
    "restText": "120–180 s",
    "note": "Escápulas estáveis; amplitude confortável.",
    "priority": "Peitoral"
  },
  {
    "id": 7,
    "day": "B",
    "name": "Supino inclinado com halteres",
    "group": "Peito",
    "sets": [
      2,
      3,
      3
    ],
    "lo": 8,
    "hi": 12,
    "rest": 120,
    "restText": "120–180 s",
    "note": "Mesma carga em cada mão.",
    "priority": "Peitoral superior — prioridade"
  },
  {
    "id": 8,
    "day": "B",
    "name": "Crucifixo na máquina",
    "group": "Peito",
    "sets": [
      2,
      2,
      3
    ],
    "lo": 10,
    "hi": 15,
    "rest": 60,
    "restText": "60–90 s",
    "note": "Controle a abertura.",
    "priority": "Peitoral"
  },
  {
    "id": 9,
    "day": "B",
    "name": "Desenvolvimento na máquina",
    "group": "Ombros",
    "sets": [
      2,
      2,
      3
    ],
    "lo": 8,
    "hi": 12,
    "rest": 120,
    "restText": "120–180 s",
    "note": "Não force amplitude dolorosa.",
    "priority": "Deltoide anterior"
  },
  {
    "id": 10,
    "day": "B",
    "name": "Elevação lateral com halteres",
    "group": "Ombros",
    "sets": [
      2,
      3,
      3
    ],
    "lo": 12,
    "hi": 20,
    "rest": 60,
    "restText": "60–90 s",
    "note": "Evite impulso.",
    "priority": "Deltoide lateral — prioridade"
  },
  {
    "id": 11,
    "day": "C",
    "name": "Leg press 45°",
    "group": "Pernas",
    "sets": [
      2,
      3,
      3
    ],
    "lo": 8,
    "hi": 12,
    "rest": 120,
    "restText": "120–180 s",
    "note": "Não arredonde a lombar.",
    "priority": "Quadríceps e glúteos"
  },
  {
    "id": 12,
    "day": "C",
    "name": "Agachamento goblet",
    "group": "Pernas",
    "sets": [
      2,
      3,
      3
    ],
    "lo": 8,
    "hi": 12,
    "rest": 120,
    "restText": "120–180 s",
    "note": "Amplitude tolerada; pés firmes.",
    "priority": "Quadríceps e glúteos"
  },
  {
    "id": 13,
    "day": "C",
    "name": "Cadeira extensora",
    "group": "Pernas",
    "sets": [
      2,
      2,
      3
    ],
    "lo": 10,
    "hi": 15,
    "rest": 60,
    "restText": "60–90 s",
    "note": "Movimento controlado.",
    "priority": "Quadríceps"
  },
  {
    "id": 14,
    "day": "C",
    "name": "Mesa flexora",
    "group": "Pernas",
    "sets": [
      2,
      3,
      3
    ],
    "lo": 10,
    "hi": 15,
    "rest": 60,
    "restText": "60–90 s",
    "note": "Evite elevar o quadril.",
    "priority": "Posteriores"
  },
  {
    "id": 15,
    "day": "C",
    "name": "Levantamento romeno com halteres",
    "group": "Pernas",
    "sets": [
      2,
      2,
      3
    ],
    "lo": 8,
    "hi": 12,
    "rest": 120,
    "restText": "120–180 s",
    "note": "Quadril para trás; coluna neutra.",
    "priority": "Posteriores e glúteos"
  },
  {
    "id": 16,
    "day": "C",
    "name": "Panturrilha em pé na máquina",
    "group": "Pernas",
    "sets": [
      2,
      3,
      3
    ],
    "lo": 10,
    "hi": 20,
    "rest": 60,
    "restText": "60–90 s",
    "note": "Amplitude confortável.",
    "priority": "Panturrilha"
  },
  {
    "id": 17,
    "day": "D",
    "name": "Rosca direta com barra W",
    "group": "Bíceps",
    "sets": [
      2,
      3,
      3
    ],
    "lo": 8,
    "hi": 12,
    "rest": 60,
    "restText": "60–90 s",
    "note": "Cotovelos estáveis.",
    "priority": "Bíceps"
  },
  {
    "id": 18,
    "day": "D",
    "name": "Rosca alternada com halteres",
    "group": "Bíceps",
    "sets": [
      2,
      2,
      3
    ],
    "lo": 10,
    "hi": 12,
    "rest": 60,
    "restText": "60–90 s",
    "note": "Evite balanço.",
    "priority": "Bíceps"
  },
  {
    "id": 19,
    "day": "D",
    "name": "Rosca martelo",
    "group": "Bíceps",
    "sets": [
      2,
      2,
      2
    ],
    "lo": 10,
    "hi": 12,
    "rest": 60,
    "restText": "60–90 s",
    "note": "Pegada neutra.",
    "priority": "Braquial"
  },
  {
    "id": 20,
    "day": "D",
    "name": "Tríceps na polia com corda",
    "group": "Tríceps",
    "sets": [
      2,
      3,
      3
    ],
    "lo": 10,
    "hi": 12,
    "rest": 60,
    "restText": "60–90 s",
    "note": "Cotovelos junto ao tronco.",
    "priority": "Tríceps"
  },
  {
    "id": 21,
    "day": "D",
    "name": "Tríceps acima da cabeça na polia",
    "group": "Tríceps",
    "sets": [
      2,
      2,
      3
    ],
    "lo": 10,
    "hi": 15,
    "rest": 60,
    "restText": "60–90 s",
    "note": "Amplitude confortável.",
    "priority": "Cabeça longa do tríceps"
  },
  {
    "id": 22,
    "day": "D",
    "name": "Tríceps unilateral na polia",
    "group": "Tríceps",
    "sets": [
      2,
      2,
      2
    ],
    "lo": 10,
    "hi": 15,
    "rest": 60,
    "restText": "60–90 s",
    "note": "Mesma carga por lado.",
    "priority": "Tríceps"
  }
];
