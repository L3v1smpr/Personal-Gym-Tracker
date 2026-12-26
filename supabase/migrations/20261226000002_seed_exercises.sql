-- ==============================================================================
-- FuerzaLog — Seed de Catálogo Global (58 ejercicios curados en español)
-- Migración: 20261226000002_seed_exercises.sql
--
-- Incluye los 12 ejercicios de muestra licenciados de MoveKit (con video 3D local
-- inmediato) más 46 ejercicios esenciales cubriendo barra, mancuernas, máquinas,
-- poleas, calistenia libre/lastrada/asistida, isométricos y cardio/deporte.
-- Idempotente: puede ejecutarse varias veces sin duplicar filas.
-- ==============================================================================

INSERT INTO public.exercises (
  user_id,
  name_es,
  canonical_name_en,
  aliases_es,
  aliases_en,
  modality,
  tracking_type,
  primary_muscle,
  secondary_muscles,
  equipment,
  execution_cues,
  movekit_exercise_id,
  anatomy_reference_url
)
VALUES
  -- ============================================================================
  -- 1–12: MUESTRA LICENCIADA MOVEKIT (clips 3D locales incluidos desde día 1)
  -- ============================================================================
  (
    NULL,
    'Hip Thrust con Barra',
    'Barbell Hip Thrust',
    ARRAY['empuje de cadera', 'puente de glúteos con barra', 'hip thrust'],
    ARRAY['barbell glute bridge', 'hip bridge'],
    'barbell',
    'weight_reps',
    'Glúteos',
    ARRAY['Isquiotibiales', 'Core'],
    'Barra olímpica y banco',
    ARRAY[
      'Apoya la zona inferior de las escápulas contra el borde del banco con almohadilla sobre la cadera.',
      'Mantén las tibias verticales al punto más alto del recorrido y el mentón ligeramente recogido.',
      'Empuja a través de los talones realizando una retroversión pélvica controlada al bloquear arriba.',
      'Evita hiperextender la zona lumbar en la parte superior.'
    ],
    'barbell-hip-thrust',
    NULL
  ),
  (
    NULL,
    'Sentadilla Goblet con Mancuerna',
    'Dumbbell Goblet Squat',
    ARRAY['sentadilla copa', 'goblet squat', 'sentadilla con mancuerna al pecho'],
    ARRAY['goblet squat', 'db goblet squat'],
    'dumbbell',
    'weight_reps',
    'Cuádriceps',
    ARRAY['Glúteos', 'Core'],
    'Mancuerna',
    ARRAY[
      'Sostén la mancuerna pegada al pecho por la cabeza superior con los codos apuntando hacia abajo.',
      'Desciende entre las caderas manteniendo el torso erguido y los talones firmes en el suelo.',
      'Lleva las rodillas en línea con la punta de los pies al bajar.',
      'Sube empujando el suelo sin dejar que el pecho se incline hacia adelante.'
    ],
    'dumbbell-goblet-squat',
    NULL
  ),
  (
    NULL,
    'Press de Hombros Sentado con Mancuernas',
    'Dumbbell Seated Overhead Press',
    ARRAY['press militar sentado', 'press de hombro con mancuernas', 'press hombro'],
    ARRAY['seated dumbbell shoulder press', 'db overhead press'],
    'dumbbell',
    'weight_reps',
    'Hombros',
    ARRAY['Tríceps', 'Trapecio'],
    'Mancuernas y banco con respaldo',
    ARRAY[
      'Ajusta el respaldo casi vertical y apoya firmemente glúteos y espalda alta.',
      'Sitúa los codos ligeramente adelantados (plano escapular, unos 30°).',
      'Empuja hacia arriba sin arquear excesivamente la zona lumbar ni chocar las mancuernas.',
      'Desciende de forma controlada hasta que las mancuernas queden a la altura de las orejas.'
    ],
    'dumbbell-seated-overhead-press',
    NULL
  ),
  (
    NULL,
    'Remo de Pie en Polea',
    'Cable Row Bar Standing Row',
    ARRAY['remo parado en polea', 'remo de pie con agarre neutro', 'remo cable'],
    ARRAY['standing cable row', 'standing neutral-grip cable row'],
    'cable',
    'weight_reps',
    'Espalda',
    ARRAY['Bíceps', 'Core'],
    'Máquina de poleas',
    ARRAY[
      'Coloca la polea a la altura media del torso y da un paso atrás para generar tensión.',
      'Activa el abdomen y mantén las rodillas ligeramente flexionadas para estabilizar.',
      'Tira llevando los codos pegados al costado y retrayendo las escápulas al final.',
      'Vuelve a extender los brazos sin balancear la espalda hacia adelante.'
    ],
    'cable-row-bar-standing-row',
    NULL
  ),
  (
    NULL,
    'Jalón en Máquina',
    'Machine Pulldown',
    ARRAY['jalón al pecho en máquina', 'pulldown máquina', 'dorsalera máquina'],
    ARRAY['plate loaded pulldown', 'lat pulldown machine'],
    'machine',
    'weight_reps',
    'Espalda',
    ARRAY['Bíceps', 'Hombros'],
    'Máquina de jalón',
    ARRAY[
      'Ajusta el soporte de muslos para mantener la cadera fijada al asiento.',
      'Inicia el movimiento deprimiendo los hombros antes de flexionar los codos.',
      'Lleva los agarres hacia la parte alta del pecho manteniendo la columna neutra.',
      'Controla la subida permitiendo un estiramiento completo del dorsal.'
    ],
    'machine-pulldown',
    NULL
  ),
  (
    NULL,
    'Aperturas de Pecho en Máquina (Pec Deck)',
    'Machine Pec Fly',
    ARRAY['pec deck', 'mariposa pecho', 'aperturas en máquina', 'fly en máquina'],
    ARRAY['pec deck fly', 'butterfly machine', 'chest fly machine'],
    'machine',
    'weight_reps',
    'Pecho',
    ARRAY['Hombros'],
    'Máquina Pec Deck',
    ARRAY[
      'Regula el asiento para que los agarres queden a la altura del esternón medio.',
      'Mantén las escápulas retraídas contra el respaldo durante toda la serie.',
      'Junta los brazos trazando un arco amplio con los codos ligeramente flexionados.',
      'Detén la apertura antes de perder tensión o molestar la parte anterior del hombro.'
    ],
    'machine-pec-fly',
    NULL
  ),
  (
    NULL,
    'Curl Predicador con Barra Z',
    'EZ Bar Preacher Curl',
    ARRAY['curl scott', 'curl banco scott', 'predicador barra z'],
    ARRAY['preacher curl', 'scott curl'],
    'barbell',
    'weight_reps',
    'Bíceps',
    ARRAY['Antebrazos'],
    'Barra Z y banco predicador',
    ARRAY[
      'Apoya toda la parte posterior de los brazos sobre el acolchado del banco.',
      'Mantén las muñecas neutras y evita despegar las axilas o los hombros.',
      'Baja con control sin bloquear bruscamente los codos en extensión máxima.',
      'Sube contrayendo el bíceps sin inclinarte hacia atrás.'
    ],
    'ez-bar-preacher-curl',
    NULL
  ),
  (
    NULL,
    'Rompecráneos Declinado con Mancuernas',
    'Dumbbell Decline Skullcrusher',
    ARRAY['press francés declinado', 'extensión de tríceps declinado', 'skullcrusher'],
    ARRAY['decline dumbbell triceps extension', 'decline skull crusher'],
    'dumbbell',
    'weight_reps',
    'Tríceps',
    ARRAY['Hombros'],
    'Mancuernas y banco declinado',
    ARRAY[
      'Asegura los pies en el soporte del banco declinado y sujeta las mancuernas con agarre neutro.',
      'Mantén los brazos ligeramente inclinados hacia atrás para sostener tensión continua.',
      'Flexiona solo los codos llevando las mancuernas junto a los laterales de la cabeza.',
      'Extiende con control sin abrir los codos hacia afuera.'
    ],
    'dumbbell-decline-skullcrusher',
    NULL
  ),
  (
    NULL,
    'Swing con Pesa Rusa',
    'Kettlebell Swing',
    ARRAY['balanceo kettlebell', 'swing kettlebell', 'kb swing'],
    ARRAY['kb swing', 'russian kettlebell swing'],
    'free_weight',
    'weight_reps',
    'Isquiotibiales',
    ARRAY['Glúteos', 'Lumbar', 'Core'],
    'Pesa rusa (Kettlebell)',
    ARRAY[
      'Inicia con bisagra de cadera, espalda plana y pesa ligeramente por delante de los pies.',
      'Proyecta la cadera con potencia: los brazos actúan solo como cuerdas, sin tirar con los hombros.',
      'Aprieta glúteos y abdomen al quedar de pie con el cuerpo en línea recta.',
      'Espera a que la pesa baje hacia la cadera antes de flexionar para la siguiente repetición.'
    ],
    'kettlebell-swing',
    NULL
  ),
  (
    NULL,
    'Elevación de Talón a Una Pierna',
    'Dumbbell Single Leg Calf Raise',
    ARRAY['gemelos unilateral', 'elevación de gemelo con mancuerna', 'pantorrilla a una pierna'],
    ARRAY['single leg calf raise', 'one leg calf raise'],
    'dumbbell',
    'weight_reps',
    'Gemelos',
    ARRAY['Antebrazos'],
    'Mancuerna y escalón o disco',
    ARRAY[
      'Apoya el metatarso en el borde del disco o escalón y sujétate ligeramente con la mano libre.',
      'Desciende el talón por completo haciendo una pausa breve en el estiramiento.',
      'Empuja hasta la máxima extensión plantar manteniendo la rodilla estable.',
      'Evita rebotar en la parte baja para aprovechar el trabajo real del gemelo.'
    ],
    'dumbbell-single-leg-calf-raise',
    NULL
  ),
  (
    NULL,
    'Peso Muerto Rumano a Una Pierna',
    'Single Legged Romanian Deadlifts',
    ARRAY['pmr unilateral', 'rdl a una pierna', 'peso muerto unilateral'],
    ARRAY['single leg rdl', 'one leg romanian deadlift'],
    'free_weight',
    'bodyweight_reps',
    'Isquiotibiales',
    ARRAY['Glúteos', 'Core', 'Lumbar'],
    'Peso corporal o mancuerna',
    ARRAY[
      'Mantén una ligera flexión en la rodilla de apoyo durante todo el movimiento.',
      'Lleva la cadera hacia atrás manteniendo la pelvis nivelada (sin rotarla hacia arriba).',
      'Desciende el torso al mismo ritmo que elevas la pierna trasera en línea recta.',
      'Vuelve a la vertical apretando el glúteo de la pierna apoyada.'
    ],
    'single-legged-romanian-deadlifts',
    NULL
  ),
  (
    NULL,
    'Superman Lumbar',
    'Supermans',
    ARRAY['superman', 'extensión lumbar en suelo', 'hiperextensión en suelo'],
    ARRAY['superman hold', 'floor back extension'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Lumbar',
    ARRAY['Glúteos', 'Hombros'],
    'Esterilla',
    ARRAY[
      'Acuéstate boca abajo con brazos estirados al frente y mirada dirigida al suelo.',
      'Eleva simultáneamente pecho, brazos y piernas contrayendo glúteos y zona lumbar.',
      'Sostén la contracción 1 a 2 segundos arriba sin tensar el cuello.',
      'Desciende de manera controlada hasta volver a apoyar suavemente.'
    ],
    'supermans',
    NULL
  ),

  -- ============================================================================
  -- 13–22: BARRA (Fuerza básica y sobrecarga progresiva)
  -- ============================================================================
  (
    NULL,
    'Press de Banca con Barra',
    'Barbell Bench Press',
    ARRAY['banca plana', 'press banca', 'pecho con barra'],
    ARRAY['bench press', 'flat barbell bench press'],
    'barbell',
    'weight_reps',
    'Pecho',
    ARRAY['Tríceps', 'Hombros'],
    'Barra olímpica y banco plano',
    ARRAY[
      'Retrae y deprime las escápulas apoyando firmemente los pies en el suelo (leg drive).',
      'Desciende la barra con control hacia la línea media-baja del pecho.',
      'Mantén los antebrazos verticales vistos de lado y de frente.',
      'Empuja hacia arriba y ligeramente atrás hasta bloquear sobre los hombros.'
    ],
    'barbell-bench-press',
    NULL
  ),
  (
    NULL,
    'Press Inclinado con Barra',
    'Barbell Incline Bench Press',
    ARRAY['banca inclinada barra', 'press inclinado pecho', 'inclinado con barra'],
    ARRAY['incline bench press', 'incline barbell press'],
    'barbell',
    'weight_reps',
    'Pecho',
    ARRAY['Hombros', 'Tríceps'],
    'Barra olímpica y banco inclinado',
    ARRAY[
      'Ajusta el banco entre 30° y 45° para priorizar el haz clavicular.',
      'Mantén los codos aproximadamente a 45° del torso.',
      'Toca suavemente la parte superior del pecho bajo la clavícula.',
      'Empuja con trayectoria estable sin despegar glúteos del asiento.'
    ],
    'barbell-incline-bench-press',
    NULL
  ),
  (
    NULL,
    'Sentadilla Trasera con Barra',
    'Barbell Squat',
    ARRAY['sentadilla libre', 'sentadilla con barra', 'back squat'],
    ARRAY['back squat', 'high bar squat', 'low bar squat'],
    'barbell',
    'weight_reps',
    'Cuádriceps',
    ARRAY['Glúteos', 'Isquiotibiales', 'Core'],
    'Barra olímpica y rack',
    ARRAY[
      'Toma una respiración profunda hacia el abdomen (bracing) antes de cada repetición.',
      'Apoya la barra de forma simétrica sobre trapecios o deltoides posteriores.',
      'Baja rompiendo cadera y rodillas de forma fluida manteniendo el pie completo en el suelo.',
      'Empuja el suelo manteniendo la columna neutra hasta la extensión completa.'
    ],
    'barbell-squat',
    NULL
  ),
  (
    NULL,
    'Sentadilla Frontal con Barra',
    'Front Squat',
    ARRAY['sentadilla frontal', 'front squat'],
    ARRAY['barbell front squat'],
    'barbell',
    'weight_reps',
    'Cuádriceps',
    ARRAY['Glúteos', 'Core', 'Espalda'],
    'Barra olímpica y rack',
    ARRAY[
      'Coloca la barra sobre los deltoides anteriores con los codos altos.',
      'Mantén el torso lo más vertical posible durante todo el descenso.',
      'Controla la profundidad sin perder la tensión en la espalda alta.',
      'Sube liderando con el pecho y los codos.'
    ],
    'front-squat',
    NULL
  ),
  (
    NULL,
    'Peso Muerto Convencional con Barra',
    'Barbell Deadlift',
    ARRAY['peso muerto', 'deadlift', 'peso muerto barra'],
    ARRAY['deadlift', 'conventional deadlift'],
    'barbell',
    'weight_reps',
    'Isquiotibiales',
    ARRAY['Glúteos', 'Espalda', 'Lumbar', 'Antebrazos'],
    'Barra olímpica',
    ARRAY[
      'Posiciona la barra sobre la mitad del pie y mantén las espinillas cerca de la barra.',
      'Genera tensión previa tirando de la barra antes de despegar (quita la holgura).',
      'Mantén la barra rozando las piernas y la columna neutra durante todo el tirón.',
      'Bloquea apretando glúteos sin hiperextender la espalda baja.'
    ],
    'barbell-deadlift',
    NULL
  ),
  (
    NULL,
    'Peso Muerto Rumano con Barra',
    'Barbell Romanian Deadlift',
    ARRAY['pmr barra', 'peso muerto rumano', 'rdl'],
    ARRAY['rdl', 'romanian deadlift'],
    'barbell',
    'weight_reps',
    'Isquiotibiales',
    ARRAY['Glúteos', 'Lumbar'],
    'Barra olímpica',
    ARRAY[
      'Empieza de pie y mantén una ligera flexión fija en las rodillas.',
      'Empuja la cadera horizontalmente hacia atrás manteniendo la barra pegada a los muslos.',
      'Detén el descenso cuando la cadera deje de retroceder o antes de redondear la espalda.',
      'Sube extendiendo la cadera con control.'
    ],
    'barbell-romanian-deadlift',
    NULL
  ),
  (
    NULL,
    'Press Militar de Pie con Barra',
    'Barbell Overhead Press',
    ARRAY['press militar', 'ohp', 'press de hombro con barra'],
    ARRAY['ohp', 'strict press', 'military press'],
    'barbell',
    'weight_reps',
    'Hombros',
    ARRAY['Tríceps', 'Core', 'Trapecio'],
    'Barra olímpica y rack',
    ARRAY[
      'Aprieta glúteos y abdomen para evitar arqueo lumbar.',
      'Inicia con la barra apoyada en la parte superior del pecho y antebrazos verticales.',
      'Empuja en línea vertical retirando ligeramente la cabeza al paso de la barra.',
      'Mete la cabeza bajo la barra al bloquear sobre la línea media del pie.'
    ],
    'barbell-overhead-press',
    NULL
  ),
  (
    NULL,
    'Remo con Barra Inclinado',
    'Barbell Bent Over Row',
    ARRAY['remo con barra', 'remo pendiente', 'remo 45 grados'],
    ARRAY['barbell row', 'bent over row'],
    'barbell',
    'weight_reps',
    'Espalda',
    ARRAY['Bíceps', 'Lumbar', 'Core'],
    'Barra olímpica',
    ARRAY[
      'Inclina el torso alrededor de 35° a 45° con columna neutra y cadera atrás.',
      'Tira de la barra hacia el ombligo o parte baja del esternón.',
      'Mantén el ángulo del torso estable sin impulsarte con la cadera.',
      'Desciende controlando la fase excéntrica.'
    ],
    'barbell-bent-over-row',
    NULL
  ),
  (
    NULL,
    'Curl de Bíceps con Barra',
    'Barbell Curl',
    ARRAY['curl barra recta', 'bíceps con barra', 'curl de pie'],
    ARRAY['standing barbell curl', 'bicep curl'],
    'barbell',
    'weight_reps',
    'Bíceps',
    ARRAY['Antebrazos'],
    'Barra olímpica o barra Z',
    ARRAY[
      'Mantén los codos junto al torso sin adelantarlos en exceso al subir.',
      'Evita balancear la espalda o las caderas para mover la carga.',
      'Aprieta el bíceps brevemente en el punto más alto.',
      'Baja lento en 2 a 3 segundos hasta extender casi por completo.'
    ],
    'barbell-curl',
    NULL
  ),
  (
    NULL,
    'Press de Banca Agarre Cerrado',
    'Barbell Close Grip Bench Press',
    ARRAY['press agarre cerrado', 'banca cerrada tríceps'],
    ARRAY['close grip bench press', 'cgbp'],
    'barbell',
    'weight_reps',
    'Tríceps',
    ARRAY['Pecho', 'Hombros'],
    'Barra olímpica y banco plano',
    ARRAY[
      'Coloca las manos aproximadamente al ancho de los hombros (evita cerrar en exceso).',
      'Mantén los codos pegados al cuerpo durante el descenso.',
      'Toca suavemente la parte baja del esternón.',
      'Empuja enfocando la extensión de codo.'
    ],
    'barbell-close-grip-bench-press',
    NULL
  ),

  -- ============================================================================
  -- 23–30: MANCUERNAS
  -- ============================================================================
  (
    NULL,
    'Press de Banca con Mancuernas',
    'Dumbbell Bench Press',
    ARRAY['press plano mancuernas', 'pecho mancuernas', 'banca mancuernas'],
    ARRAY['db bench press', 'flat dumbbell press'],
    'dumbbell',
    'weight_reps',
    'Pecho',
    ARRAY['Tríceps', 'Hombros'],
    'Mancuernas y banco plano',
    ARRAY[
      'Escápulas retraídas y pies firmes en el suelo.',
      'Desciende las mancuernas hasta que el pectoral se estire con control.',
      'Mantén muñecas alineadas sobre los codos.',
      'Empuja en un arco suave hacia arriba sin golpear las mancuernas.'
    ],
    'dumbbell-bench-press',
    NULL
  ),
  (
    NULL,
    'Press Inclinado con Mancuernas',
    'Dumbbell Incline Bench Press',
    ARRAY['press inclinado mancuernas', 'pecho superior mancuernas'],
    ARRAY['incline db press', 'incline dumbbell press'],
    'dumbbell',
    'weight_reps',
    'Pecho',
    ARRAY['Hombros', 'Tríceps'],
    'Mancuernas y banco inclinado',
    ARRAY[
      'Usa inclinación de 30° para maximizar el pectoral clavicular sin exceso de hombro.',
      'Baja los codos a 45° respecto al tronco.',
      'Controla una pausa breve en la parte baja antes de subir.',
      'Evita despegar la cabeza o los hombros del respaldo.'
    ],
    'dumbbell-incline-bench-press',
    NULL
  ),
  (
    NULL,
    'Remo Unilateral con Mancuerna',
    'Dumbbell Row Unilateral',
    ARRAY['remo a una mano', 'remo serrucho', 'remo con mancuerna'],
    ARRAY['one arm dumbbell row', 'single arm db row'],
    'dumbbell',
    'weight_reps',
    'Espalda',
    ARRAY['Bíceps', 'Core'],
    'Mancuerna y banco',
    ARRAY[
      'Apoya mano y rodilla contraria en el banco manteniendo la espalda plana.',
      'Lleva la mancuerna hacia la cadera trazando un arco, no recto hacia el hombro.',
      'Evita rotar el tronco para buscar impulso.',
      'Estira por completo la escápula al descender.'
    ],
    'dumbbell-row-unilateral',
    NULL
  ),
  (
    NULL,
    'Elevaciones Laterales con Mancuernas',
    'Dumbbell Lateral Raise',
    ARRAY['laterales hombro', 'vuelos laterales', 'elevación lateral'],
    ARRAY['side lateral raise', 'db lateral raise'],
    'dumbbell',
    'weight_reps',
    'Hombros',
    ARRAY['Trapecio'],
    'Mancuernas',
    ARRAY[
      'Eleva los brazos en el plano escapular (ligeramente adelantados respecto al torso).',
      'Piensa en alejar las mancuernas hacia las paredes laterales, no hacia las orejas.',
      'Mantén los codos suavemente flexionados sin encoger los trapecios.',
      'Controla el descenso en 2 segundos.'
    ],
    'dumbbell-lateral-raise',
    NULL
  ),
  (
    NULL,
    'Sentadilla Búlgara con Mancuernas',
    'Dumbbell Bulgarian Split Squat',
    ARRAY['búlgaras', 'sentadilla búlgara', 'zancada búlgara'],
    ARRAY['bulgarian split squat', 'rear foot elevated split squat'],
    'dumbbell',
    'weight_reps',
    'Cuádriceps',
    ARRAY['Glúteos', 'Isquiotibiales', 'Core'],
    'Mancuernas y banco',
    ARRAY[
      'Apoya el empeine trasero en el banco sin cargar demasiado peso sobre esa pierna.',
      'Inclina ligeramente el torso para mayor énfasis en glúteo o mantenlo recto para cuádriceps.',
      'Desciende controlado hasta que la rodilla trasera se acerque al suelo.',
      'Empuja con el pie delantero manteniendo la rodilla estable.'
    ],
    'dumbbell-bulgarian-split-squat',
    NULL
  ),
  (
    NULL,
    'Zancadas con Mancuernas',
    'Dumbbell Alternating Forward Lunge',
    ARRAY['estocadas', 'desplantes', 'zancadas frontales'],
    ARRAY['dumbbell lunges', 'forward lunges'],
    'dumbbell',
    'weight_reps',
    'Cuádriceps',
    ARRAY['Glúteos', 'Isquiotibiales'],
    'Mancuernas',
    ARRAY[
      'Da un paso amplio al frente y absorbe el descenso de forma controlada.',
      'Mantén la rodilla delantera alineada con el pie.',
      'Empuja con fuerza con la pierna adelantada para volver a la posición inicial.',
      'Alterna piernas manteniendo el tronco firme y erguido.'
    ],
    'dumbbell-alternating-forward-lunge',
    NULL
  ),
  (
    NULL,
    'Curl Martillo con Mancuernas',
    'Dumbbell Hammer Curl',
    ARRAY['curl martillo', 'martillo bíceps'],
    ARRAY['hammer curl', 'neutral grip curl'],
    'dumbbell',
    'weight_reps',
    'Bíceps',
    ARRAY['Antebrazos'],
    'Mancuernas',
    ARRAY[
      'Sujeta las mancuernas con palmas enfrentadas durante toda la repetición.',
      'Mantén los codos pegados al costado sin adelantar los hombros.',
      'Controla la subida y pausa 1 segundo en la contracción máxima.',
      'Desciende sin balanceo.'
    ],
    'dumbbell-hammer-curl',
    NULL
  ),
  (
    NULL,
    'Press Arnold con Mancuernas',
    'Arnold Press',
    ARRAY['press arnold', 'arnold'],
    ARRAY['dumbbell arnold press'],
    'dumbbell',
    'weight_reps',
    'Hombros',
    ARRAY['Tríceps'],
    'Mancuernas y banco con respaldo',
    ARRAY[
      'Inicia con las mancuernas frente a la barbilla y las palmas mirando hacia ti.',
      'Rota las palmas hacia afuera mientras empujas verticalmente.',
      'Evita arquear la espalda al bloquear sobre la cabeza.',
      'Invierte la rotación de forma fluida al regresar.'
    ],
    'arnold-press',
    NULL
  ),

  -- ============================================================================
  -- 31–41: MÁQUINAS Y POLEAS
  -- ============================================================================
  (
    NULL,
    'Prensa de Piernas 45°',
    'Machine Leg Press',
    ARRAY['prensa pierna', 'leg press', 'prensa inclinada'],
    ARRAY['45 degree leg press', 'leg press'],
    'machine',
    'weight_reps',
    'Cuádriceps',
    ARRAY['Glúteos', 'Isquiotibiales'],
    'Máquina de prensa',
    ARRAY[
      'Apoya toda la espalda y cadera firmemente contra el respaldo sin despegar el sacro.',
      'Coloca los pies al ancho de hombros con puntas ligeramente abiertas.',
      'Baja hasta la máxima profundidad posible sin redondear la zona lumbar.',
      'Extiende casi por completo sin bloquear bruscamente las rodillas.'
    ],
    'machine-leg-press',
    NULL
  ),
  (
    NULL,
    'Extensión de Cuádriceps en Máquina',
    'Machine Leg Extension',
    ARRAY['extensión de piernas', 'sillón de cuádriceps', 'leg extension'],
    ARRAY['leg extension', 'quad extension'],
    'machine',
    'weight_reps',
    'Cuádriceps',
    ARRAY[]::text[],
    'Máquina de extensiones',
    ARRAY[
      'Alinea el eje de la máquina con la articulación de la rodilla.',
      'Sujétate firme a los agarres laterales para mantener la cadera fija.',
      'Sube con potencia y aguanta 1 segundo en la contracción máxima.',
      'Desciende lento en 2 a 3 segundos sin dejar caer las placas.'
    ],
    'machine-leg-extension',
    NULL
  ),
  (
    NULL,
    'Curl Femoral Sentado',
    'Seated Leg Curl',
    ARRAY['femoral sentado', 'curl isquiotibiales sentado'],
    ARRAY['seated hamstring curl'],
    'machine',
    'weight_reps',
    'Isquiotibiales',
    ARRAY['Gemelos'],
    'Máquina de curl femoral sentado',
    ARRAY[
      'Asegura la almohadilla sobre los muslos para bloquear cualquier elevación de cadera.',
      'Alinea el eje de la máquina con el lateral de la rodilla.',
      'Flexiona llevando los talones lo más atrás posible.',
      'Controla la vuelta hasta sentir el estiramiento completo.'
    ],
    'seated-leg-curl',
    NULL
  ),
  (
    NULL,
    'Curl Femoral Tumbado',
    'Lying Leg Curl',
    ARRAY['femoral tumbado', 'femoral acostado'],
    ARRAY['lying hamstring curl', 'prone leg curl'],
    'machine',
    'weight_reps',
    'Isquiotibiales',
    ARRAY['Gemelos'],
    'Máquina de curl femoral tumbado',
    ARRAY[
      'Mantén las caderas pegadas al banco durante toda la repetición.',
      'Evita despegar el pecho o arquear excesivamente la zona lumbar.',
      'Lleva el rodillo hacia los glúteos con una pausa breve.',
      'Desciende de forma controlada.'
    ],
    'lying-leg-curl',
    NULL
  ),
  (
    NULL,
    'Jalón al Pecho en Polea',
    'Lat Pulldown',
    ARRAY['jalón al pecho', 'jalón polea alta', 'lat pulldown'],
    ARRAY['wide grip lat pulldown', 'cable pulldown'],
    'cable',
    'weight_reps',
    'Espalda',
    ARRAY['Bíceps'],
    'Polea alta',
    ARRAY[
      'Ajusta el rodillo sobre los muslos para evitar levantarte.',
      'Inclina el torso unos 10° a 15° hacia atrás sin balancear.',
      'Tira de los codos hacia abajo y ligeramente adelante hasta la parte alta del pecho.',
      'Extiende arriba permitiendo la elevación controlada de escápulas.'
    ],
    'lat-pulldown',
    NULL
  ),
  (
    NULL,
    'Remo Sentado en Polea Baja',
    'Machine Seated Cable Row',
    ARRAY['remo gironda', 'remo sentado polea', 'remo polea baja'],
    ARRAY['seated cable row', 'low cable row'],
    'cable',
    'weight_reps',
    'Espalda',
    ARRAY['Bíceps', 'Trapecio'],
    'Polea baja',
    ARRAY[
      'Siéntate con el pecho alto y ligera flexión en rodillas.',
      'Mantén el tronco estable evitando balancearlo atrás y adelante.',
      'Tira del agarre hacia el abdomen apretando escápulas al final.',
      'Controla la vuelta estirando los dorsales sin perder postura.'
    ],
    'machine-seated-cable-row',
    NULL
  ),
  (
    NULL,
    'Cruce de Poleas para Pecho',
    'Cable Pec Fly',
    ARRAY['cruces en polea', 'aperturas en polea', 'cable fly'],
    ARRAY['cable chest fly', 'cable crossover'],
    'cable',
    'weight_reps',
    'Pecho',
    ARRAY['Hombros'],
    'Doble polea',
    ARRAY[
      'Da un paso al frente para estabilizar y mantener tensión constante desde el inicio.',
      'Mantén codos suavemente doblados en un ángulo fijo.',
      'Cierra las manos por delante del pecho como si abrazaras un barril.',
      'Vuelve controlando el estiramiento del pectoral.'
    ],
    'cable-pec-fly',
    NULL
  ),
  (
    NULL,
    'Extensión de Tríceps en Polea con Cuerda',
    'Cable Rope Pushdown',
    ARRAY['tríceps cuerda', 'jalón tríceps cuerda', 'pushdown cuerda'],
    ARRAY['tricep rope pushdown', 'rope pushdown'],
    'cable',
    'weight_reps',
    'Tríceps',
    ARRAY[]::text[],
    'Polea alta con cuerda',
    ARRAY[
      'Mantén los codos fijos a los lados del cuerpo durante todo el movimiento.',
      'Extiende por completo separando suavemente los extremos de la cuerda abajo.',
      'Evita usar el peso del torso para empujar la carga.',
      'Regresa hasta superar los 90° de flexión en el codo.'
    ],
    'cable-rope-pushdown',
    NULL
  ),
  (
    NULL,
    'Face Pull en Polea',
    'Machine Face Pulls',
    ARRAY['face pull', 'tirón a la cara', 'hombro posterior polea'],
    ARRAY['cable rope face pull', 'face pull'],
    'cable',
    'weight_reps',
    'Hombros',
    ARRAY['Espalda', 'Trapecio'],
    'Polea alta con cuerda',
    ARRAY[
      'Coloca la polea a la altura del rostro o ligeramente por encima.',
      'Tira separando la cuerda hacia los lados de las orejas con rotación externa.',
      'Mantén el pecho alto y evita arquear la zona lumbar.',
      'Aprieta el deltoides posterior y trapecio medio 1 segundo.'
    ],
    'machine-face-pulls',
    NULL
  ),
  (
    NULL,
    'Crunch Abdominal en Polea de Rodillas',
    'Kneeling Cable Crunch',
    ARRAY['crunch en polea', 'abdominales polea', 'cable crunch'],
    ARRAY['cable crunch', 'ab crunch cable'],
    'cable',
    'weight_reps',
    'Core',
    ARRAY[]::text[],
    'Polea alta con cuerda',
    ARRAY[
      'Sostén la cuerda junto a los lados de la cabeza sin tirar con el cuello.',
      'Mantén la cadera fija en su sitio durante toda la repetición.',
      'Flexiona activamente la columna acercando las costillas a la pelvis.',
      'Vuelve despacio extendiendo el abdomen sin perder control.'
    ],
    'kneeling-cable-crunch',
    NULL
  ),
  (
    NULL,
    'Elevación de Talones Sentado',
    'Seated Calf Raise',
    ARRAY['gemelos sentado', 'sóleo máquina', 'pantorrilla sentado'],
    ARRAY['seated calf raise machine'],
    'machine',
    'weight_reps',
    'Gemelos',
    ARRAY[]::text[],
    'Máquina de gemelos sentado',
    ARRAY[
      'Apoya la almohadilla justo sobre el final del muslo, cerca de las rodillas.',
      'Desciende lento hasta un estiramiento profundo del sóleo.',
      'Sube todo lo posible contrayendo durante 1 segundo arriba.',
      'Evita el rebote elástico del tendón de Aquiles.'
    ],
    'seated-calf-raise',
    NULL
  ),

  -- ============================================================================
  -- 42–50: CALISTENIA (Libre, Lastrada y Asistida)
  -- ============================================================================
  (
    NULL,
    'Dominadas Pronas',
    'Pull Ups',
    ARRAY['dominadas', 'dominadas libres', 'pull ups'],
    ARRAY['pull-ups', 'bodyweight pull up'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Espalda',
    ARRAY['Bíceps', 'Core', 'Antebrazos'],
    'Barra de dominadas',
    ARRAY[
      'Parte de colgado activo (escápulas deprimidas y core firme).',
      'Lleva el pecho hacia la barra evitando balancear las piernas (kipping).',
      'Supera la barra con la barbilla sin estirar el cuello.',
      'Desciende lento hasta extender casi por completo los codos.'
    ],
    'pull-ups',
    NULL
  ),
  (
    NULL,
    'Dominadas Lastradas',
    'Weighted Pull Ups',
    ARRAY['dominadas con lastre', 'dominada lastrada', 'weighted pull up'],
    ARRAY['weighted pull-ups', 'belt pull up'],
    'calisthenics_weighted',
    'weighted_bodyweight_reps',
    'Espalda',
    ARRAY['Bíceps', 'Core', 'Antebrazos'],
    'Barra de dominadas y cinturón de lastre',
    ARRAY[
      'Registra el peso añadido en el campo Lastre; el sistema sumará tu peso corporal.',
      'Estabiliza el disco o mancuerna para que no oscile durante la subida.',
      'Mantén el cuerpo en bloque (abdomen y glúteos activos).',
      'Prioriza rango completo antes de añadir más lastre.'
    ],
    'weighted-pull-ups',
    NULL
  ),
  (
    NULL,
    'Dominadas Asistidas en Máquina',
    'Machine Assisted Pull Up',
    ARRAY['dominadas asistidas', 'dominadas contrapeso'],
    ARRAY['assisted pull up', 'counterweight pull up'],
    'calisthenics_bodyweight',
    'assisted_bodyweight_reps',
    'Espalda',
    ARRAY['Bíceps', 'Core'],
    'Máquina de dominadas asistidas',
    ARRAY[
      'Registra los kg de asistencia/contrapeso; la carga efectiva será peso corporal menos asistencia.',
      'Mantén la espalda alta firme al iniciar la tracción.',
      'Controla la bajada para no chocar con el soporte.',
      'Reduce gradualmente la asistencia como progresión.'
    ],
    'machine-assisted-pull-up',
    NULL
  ),
  (
    NULL,
    'Dominadas Supinas (Chin-Ups)',
    'Chin Ups',
    ARRAY['chin ups', 'dominadas agarre supino', 'dominadas bíceps'],
    ARRAY['chin-ups', 'underhand pull up'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Espalda',
    ARRAY['Bíceps', 'Core'],
    'Barra de dominadas',
    ARRAY[
      'Agarra la barra con las palmas mirando hacia ti al ancho de los hombros.',
      'Tira manteniendo los codos cerca del cuerpo.',
      'Lleva la parte superior del pecho hacia la barra.',
      'Desciende de forma controlada hasta la extensión completa.'
    ],
    'chin-ups',
    NULL
  ),
  (
    NULL,
    'Fondos en Paralelas',
    'Parallel Bar Dips',
    ARRAY['fondos', 'fondos libres', 'dips en paralelas'],
    ARRAY['dips', 'parallel bar dips', 'chest dips'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Pecho',
    ARRAY['Tríceps', 'Hombros'],
    'Barras paralelas',
    ARRAY[
      'Inicia con brazos bloqueados y hombros lejos de las orejas.',
      'Inclina ligeramente el torso al frente para enfatizar el pectoral.',
      'Desciende hasta que el hombro alcance aproximadamente la altura del codo.',
      'Empuja fuerte manteniendo los codos controlados.'
    ],
    'parralel-bar-dips',
    NULL
  ),
  (
    NULL,
    'Fondos en Paralelas Lastrados',
    'Weighted Parallel Bar Dips',
    ARRAY['fondos lastrados', 'fondos con lastre', 'weighted dips'],
    ARRAY['weighted dips', 'weighted parallel bar dips'],
    'calisthenics_weighted',
    'weighted_bodyweight_reps',
    'Pecho',
    ARRAY['Tríceps', 'Hombros'],
    'Barras paralelas y cinturón de lastre',
    ARRAY[
      'Asegura el cinturón de lastre sin balanceos antes de descender.',
      'Registra únicamente el lastre extra; la app calcula tu carga total con tu peso corporal.',
      'Mantén las escápulas estables y desciende a profundidad segura.',
      'Bloquea los codos de forma controlada en la parte superior.'
    ],
    'parralel-bar-dips',
    NULL
  ),
  (
    NULL,
    'Flexiones de Brazos (Lagartijas)',
    'Push Up',
    ARRAY['flexiones', 'lagartijas', 'pechadas', 'push ups'],
    ARRAY['push-up', 'pushup', 'bodyweight push up'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Pecho',
    ARRAY['Tríceps', 'Hombros', 'Core'],
    'Peso corporal',
    ARRAY[
      'Mantén el cuerpo en línea recta desde la cabeza hasta los talones.',
      'Coloca los codos a unos 45° respecto al tronco.',
      'Desciende hasta rozar el suelo con el pecho sin hundir la cadera.',
      'Empuja el suelo abriendo ligeramente las escápulas al final.'
    ],
    'push-up',
    NULL
  ),
  (
    NULL,
    'Muscle-Up en Barra',
    'Muscle-up',
    ARRAY['muscle up', 'subida de fuerza en barra', 'bar muscle up'],
    ARRAY['bar muscle up', 'strict muscle up'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Espalda',
    ARRAY['Pecho', 'Tríceps', 'Hombros', 'Core'],
    'Barra alta',
    ARRAY[
      'Ejecuta una tracción explosiva hacia el pecho alto o abdomen superior.',
      'Realiza la transición llevando los hombros sobre la barra y las muñecas al frente.',
      'Finaliza empujando en fondo hasta bloquear los codos arriba.',
      'Controla la bajada para proteger codos y hombros.'
    ],
    'muscle-up',
    NULL
  ),
  (
    NULL,
    'Elevación de Piernas Colgado',
    'Hanging Leg Raise',
    ARRAY['elevaciones colgado', 'abs en barra', 'hanging leg raise'],
    ARRAY['leg raise', 'toes to bar progression'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Core',
    ARRAY['Antebrazos', 'Hombros'],
    'Barra de dominadas',
    ARRAY[
      'Evita el balanceo manteniendo el abdomen ligeramente activo desde el inicio.',
      'No te limites a subir las piernas: enrolla la pelvis hacia el pecho.',
      'Controla el descenso sin dejar caer las piernas.',
      'Si cuesta recto, flexiona rodillas manteniendo la retroversión pélvica.'
    ],
    'hanging-leg-raise',
    NULL
  ),

  -- ============================================================================
  -- 51–53: ISOMÉTRICOS POR TIEMPO
  -- ============================================================================
  (
    NULL,
    'Plancha Abdominal Isométrica',
    'Front Plank on Elbows',
    ARRAY['plancha', 'plank', 'plancha frontal', 'isométrico core'],
    ARRAY['front plank', 'forearm plank', 'plank'],
    'isometric_time',
    'duration_only',
    'Core',
    ARRAY['Hombros', 'Glúteos'],
    'Esterilla',
    ARRAY[
      'Apoya antebrazos con codos directamente bajo los hombros.',
      'Realiza retroversión pélvica apretando glúteos y abdomen.',
      'Mantén cuello neutro mirando entre tus manos.',
      'Finaliza la serie cuando la zona lumbar empiece a hundirse.'
    ],
    'front-plank',
    NULL
  ),
  (
    NULL,
    'Plancha Lateral Isométrica',
    'Elbow Side Plank',
    ARRAY['plancha lateral', 'side plank', 'oblicuos isométrico'],
    ARRAY['side plank', 'elbow side plank'],
    'isometric_time',
    'duration_only',
    'Core',
    ARRAY['Hombros', 'Glúteos'],
    'Esterilla',
    ARRAY[
      'Alinea codo bajo el hombro y forma una línea recta de pies a cabeza.',
      'Eleva la cadera sin permitir que caiga ni rote hacia adelante.',
      'Mantén respiración fluida y constante durante todo el tiempo.',
      'Trabaja ambos lados de forma equilibrada.'
    ],
    'elbow-side-plank',
    NULL
  ),
  (
    NULL,
    'Colgado Pasivo en Barra (Dead Hang)',
    'Dead Hang',
    ARRAY['dead hang', 'colgado en barra', 'agarre isométrico'],
    ARRAY['passive hang', 'bar hang', 'grip hang'],
    'isometric_time',
    'duration_only',
    'Antebrazos',
    ARRAY['Espalda', 'Hombros'],
    'Barra de dominadas',
    ARRAY[
      'Sujeta la barra con agarre firme rodeándola con el pulgar.',
      'Deja que el torso cuelgue relajando suavemente la columna o activa escápulas si buscas estabilidad.',
      'Mantén respiración profunda y controlada.',
      'Ideal para fortalecer agarre y descomprimir hombros y espalda.'
    ],
    NULL,
    NULL
  ),

  -- ============================================================================
  -- 54–58: CARDIO Y DEPORTE
  -- ============================================================================
  (
    NULL,
    'Trote Continuo (Carrera)',
    'Long Run',
    ARRAY['trote', 'correr', 'running', 'carrera continua'],
    ARRAY['running', 'jogging', 'steady run'],
    'cardio_sport',
    'distance_duration',
    'Cardio',
    ARRAY['Cuádriceps', 'Isquiotibiales', 'Gemelos'],
    'Ninguno o cinta',
    ARRAY[
      'Mantén un ritmo sostenible que te permita hablar en frases cortas (zona 2).',
      'Conserva una cadencia cómoda evitando zancadas demasiado largas.',
      'Registra distancia en km y duración total para seguir evolución.',
      'Anota sensaciones de piernas y energía al finalizar.'
    ],
    'long-run',
    NULL
  ),
  (
    NULL,
    'Intervalos de Carrera (HIIT)',
    'Running Intervals',
    ARRAY['intervalos', 'series de velocidad', 'hiit carrera', 'sprints'],
    ARRAY['hiit run', 'sprint intervals'],
    'cardio_sport',
    'distance_duration',
    'Cardio',
    ARRAY['Cuádriceps', 'Isquiotibiales', 'Gemelos', 'Glúteos'],
    'Pista, exterior o cinta',
    ARRAY[
      'Realiza un calentamiento suave de 5 a 10 minutos antes de los intervalos.',
      'Mantén una intensidad alta pero controlada en cada bloque rápido.',
      'Usa las recuperaciones para bajar pulsaciones con trote muy suave o caminata.',
      'Anota distancia, tiempo total y RIR/esfuerzo percibido.'
    ],
    'running-intervals',
    NULL
  ),
  (
    NULL,
    'Remo Ergómetro (Constante)',
    'Steady-State Rowing Machine',
    ARRAY['remo cardio', 'máquina de remo', 'concept2', 'ergómetro'],
    ARRAY['rowing machine', 'erg row'],
    'cardio_sport',
    'distance_duration',
    'Cardio',
    ARRAY['Espalda', 'Cuádriceps', 'Glúteos', 'Core'],
    'Máquina de remo',
    ARRAY[
      'Sigue la secuencia piernas, torso, brazos al tirar y el orden inverso al volver.',
      'Mantén la espalda neutra y los hombros relajados.',
      'Prioriza ritmo constante antes que tirones bruscos.',
      'Registra distancia y tiempo para comparar ritmo medio.'
    ],
    'rowing-machine-steady-state',
    NULL
  ),
  (
    NULL,
    'Bicicleta Estática / Spinning',
    'Indoor Cycling (Spin Bike)',
    ARRAY['bicicleta', 'spinning', 'ciclo indoor', 'cardio bici'],
    ARRAY['stationary bike', 'cycling', 'spin'],
    'cardio_sport',
    'distance_duration',
    'Cardio',
    ARRAY['Cuádriceps', 'Glúteos', 'Gemelos'],
    'Bicicleta estática',
    ARRAY[
      'Ajusta el sillín a la altura de la cadera dejando una ligera flexión de rodilla abajo.',
      'Evita apoyarte excesivamente en el manillar.',
      'Mantén una cadencia estable entre 75 y 95 RPM según resistencia.',
      'Registra distancia estimada y duración.'
    ],
    'indoor-cycling-spin',
    NULL
  ),
  (
    NULL,
    'Partido de Fútbol',
    'Football Match',
    ARRAY['fútbol', 'partido', 'pichanga', 'fulbito', 'soccer'],
    ARRAY['soccer match', 'football game'],
    'cardio_sport',
    'duration_only',
    'Cardio',
    ARRAY['Cuádriceps', 'Isquiotibiales', 'Gemelos', 'Glúteos'],
    'Cancha y calzado deportivo',
    ARRAY[
      'Calienta movilidad de cadera, tobillos y aceleraciones progresivas antes de jugar.',
      'Registra la duración real del partido para cuantificar fatiga acumulada.',
      'Ajusta el volumen de pierna de los días cercanos según tu nivel de agujetas.',
      'Usa las notas de sensaciones para documentar molestias o fatiga.'
    ],
    NULL,
    NULL
  )
ON CONFLICT (name_es) WHERE user_id IS NULL DO NOTHING;
