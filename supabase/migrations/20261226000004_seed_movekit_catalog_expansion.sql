-- ==============================================================================
-- FuerzaLog — Expansión de Catálogo Global desde MoveKit (+120 ejercicios)
-- Migración: 20261226000004_seed_movekit_catalog_expansion.sql
--
-- Añade 120 ejercicios verificados del catálogo público de MoveKit (sin repetir
-- ninguno de los 58 ejercicios de 20261226000002_seed_exercises.sql; total: 178).
-- Enfoque: gimnasio completo (barra, mancuernas, máquinas y poleas), calistenia
-- y peso corporal, core, glúteos y trabajo unilateral.
--
-- Todos incluyen canonical_name_en, aliases_en y movekit_exercise_id exactos
-- para enlazar animaciones 3D automáticamente al ejecutar `npm run movekit:sync`
-- con una clave MOVEKIT_API_KEY licenciada.
--
-- Idempotente: puede ejecutarse varias veces sin duplicar registros.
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
  -- GRUPO 1: Pecho — Gimnasio (1–12)
  -- ============================================================================
  (
    NULL,
    'Press Declinado con Barra',
    'Decline Barbell Bench Press',
    ARRAY['press banca declinado', 'pecho declinado con barra', 'declinado barra'],
    ARRAY['decline bench press', 'barbell decline press'],
    'barbell',
    'weight_reps',
    'Pecho',
    ARRAY['Tríceps', 'Hombros'],
    'Barra olímpica y banco declinado',
    ARRAY[
      'Asegura los pies en el soporte del banco declinado y retrae las escápulas antes de sacar la barra.',
      'Baja la barra con control hacia la parte inferior del pecho manteniendo los codos a unos 45° del torso.',
      'Empuja en línea recta hasta extender los codos sin despegar la espalda alta del banco.'
    ],
    'decline-barbell-bench-press',
    NULL
  ),
  (
    NULL,
    'Press de Suelo con Barra',
    'Barbell Floor Press',
    ARRAY['floor press con barra', 'press en el piso con barra', 'press suelo'],
    ARRAY['floor press barbell', 'lying floor press'],
    'barbell',
    'weight_reps',
    'Pecho',
    ARRAY['Tríceps', 'Hombros'],
    'Barra olímpica y soporte bajo',
    ARRAY[
      'Acuéstate en el suelo con las escápulas retraídas y las rodillas flexionadas o piernas extendidas.',
      'Desciende la barra hasta que ambos tríceps apoyen suavemente en el suelo sin rebotar.',
      'Haz una breve pausa eliminando la inercia y empuja con potencia hasta bloquear arriba.'
    ],
    'barbell-floor-press',
    NULL
  ),
  (
    NULL,
    'Press de Suelo con Mancuernas',
    'Floor Press',
    ARRAY['floor press con mancuernas', 'press en el piso mancuernas', 'press pecho suelo'],
    ARRAY['dumbbell floor press', 'db floor press'],
    'dumbbell',
    'weight_reps',
    'Pecho',
    ARRAY['Tríceps', 'Hombros'],
    'Mancuernas',
    ARRAY[
      'Mantén los codos a unos 45° del tronco y las muñecas firmes alineadas sobre los antebrazos.',
      'Baja de forma controlada hasta que los brazos toquen el suelo para proteger la articulación del hombro.',
      'Presiona hacia arriba convergiendo suavemente sin chocar las mancuernas.'
    ],
    'floor-press',
    NULL
  ),
  (
    NULL,
    'Press de Banca Neutro con Mancuernas',
    'Neutral-Grip Dumbbell Bench Press',
    ARRAY['press agarre neutro mancuernas', 'press banca neutro', 'press pecho palmas enfrentadas'],
    ARRAY['neutral grip db bench press', 'palms in dumbbell press'],
    'dumbbell',
    'weight_reps',
    'Pecho',
    ARRAY['Tríceps', 'Hombros'],
    'Mancuernas y banco plano',
    ARRAY[
      'Sujeta las mancuernas con las palmas mirándose entre sí durante todo el recorrido.',
      'Desciende con los codos pegados cerca del torso buscando un estiramiento cómodo del pectoral.',
      'Empuja activando el pecho y los tríceps manteniendo los hombros atrás y abajo.'
    ],
    'neutral-grip-dumbbell-bench-press',
    NULL
  ),
  (
    NULL,
    'Aperturas de Pecho con Mancuernas',
    'Dumbbell Chest Fly',
    ARRAY['aperturas planas', 'cristos con mancuernas', 'fly con mancuernas'],
    ARRAY['dumbbell fly', 'db chest fly', 'flat dumbbell flyes'],
    'dumbbell',
    'weight_reps',
    'Pecho',
    ARRAY['Hombros'],
    'Mancuernas y banco plano',
    ARRAY[
      'Mantén una ligera flexión fija en los codos durante todo el movimiento para no convertirlo en press.',
      'Abre los brazos en arco amplio sintiendo el estiramiento en el pecho sin forzar los hombros.',
      'Cierra apretando los pectorales en el centro del recorrido con ritmo controlado.'
    ],
    'dumbbell-chest-fly',
    NULL
  ),
  (
    NULL,
    'Press de Pecho en Máquina',
    'Machine Chest Press',
    ARRAY['chest press máquina', 'press sentado pecho', 'pecho en máquina'],
    ARRAY['seated chest press', 'chest press machine'],
    'machine',
    'weight_reps',
    'Pecho',
    ARRAY['Tríceps', 'Hombros'],
    'Máquina de press de pecho',
    ARRAY[
      'Ajusta el asiento para que los agarres queden a la altura media del esternón.',
      'Apoya firme espalda y cabeza mientras mantienes las escápulas retraídas.',
      'Empuja de forma explosiva pero controlada y regresa sin dejar que las placas choquen.'
    ],
    'machine-chest-press',
    NULL
  ),
  (
    NULL,
    'Press Inclinado en Máquina',
    'Incline Machine Chest Press',
    ARRAY['press inclinado máquina', 'pecho superior máquina', 'incline chest press'],
    ARRAY['machine incline press', 'plate loaded incline chest press'],
    'machine',
    'weight_reps',
    'Pecho',
    ARRAY['Hombros', 'Tríceps'],
    'Máquina de press inclinado',
    ARRAY[
      'Regula el asiento para alinear los agarres con la porción clavicular del pectoral.',
      'Despega el peso con control y evita encoger los hombros hacia las orejas.',
      'Extiende hacia arriba buscando contracción completa del pecho superior.'
    ],
    'incline-machine-chest-press',
    NULL
  ),
  (
    NULL,
    'Press de Banca en Máquina Smith',
    'Smith Machine Bench Press',
    ARRAY['press banca smith', 'press pecho multipower', 'multipower plano'],
    ARRAY['smith bench press', 'smith flat bench'],
    'machine',
    'weight_reps',
    'Pecho',
    ARRAY['Tríceps', 'Hombros'],
    'Máquina Smith y banco plano',
    ARRAY[
      'Coloca el banco de modo que la barra baje alineada con el centro del pecho.',
      'Fija las escápulas contra el banco y apoya ambos pies con firmeza en el suelo.',
      'Desciende en 2 a 3 segundos hasta rozar el pecho y empuja sin perder tensión.'
    ],
    'smith-machine-bench-press',
    NULL
  ),
  (
    NULL,
    'Press Inclinado en Máquina Smith',
    'Smith Machine Incline Bench Press',
    ARRAY['press inclinado smith', 'pecho inclinado multipower', 'multipower inclinado'],
    ARRAY['smith incline press', 'incline smith bench press'],
    'machine',
    'weight_reps',
    'Pecho',
    ARRAY['Hombros', 'Tríceps'],
    'Máquina Smith y banco inclinado',
    ARRAY[
      'Inclina el banco entre 30° y 45° ubicando la barra sobre la parte alta del pecho.',
      'Mantén las muñecas neutras y los codos controlados en diagonal hacia el suelo.',
      'Sube con empuje estable deteniéndote justo antes de perder la retracción escapular.'
    ],
    'smith-machine-incline-bench-press',
    NULL
  ),
  (
    NULL,
    'Cruce de Poleas de Arriba a Abajo',
    'Cable High-to-Low Fly',
    ARRAY['cruces polea alta', 'aperturas polea alta', 'pecho inferior polea'],
    ARRAY['high to low cable fly', 'decline cable fly'],
    'cable',
    'weight_reps',
    'Pecho',
    ARRAY['Hombros'],
    'Máquina de poleas altas',
    ARRAY[
      'Da un paso al frente con un pie adelantado para mantener el torso estable.',
      'Barre los agarres hacia abajo y al centro enfatizando la porción inferior del pectoral.',
      'Regresa abriendo los brazos con control manteniendo una ligera flexión de codos.'
    ],
    'cable-high-to-low-fly',
    NULL
  ),
  (
    NULL,
    'Cruce de Poleas de Abajo a Arriba',
    'Cable Low-to-High Fly',
    ARRAY['cruces polea baja', 'aperturas ascendentes polea', 'pecho superior polea'],
    ARRAY['low to high cable fly', 'incline cable fly'],
    'cable',
    'weight_reps',
    'Pecho',
    ARRAY['Hombros'],
    'Máquina de poleas bajas',
    ARRAY[
      'Configura ambas poleas en la posición inferior con el pecho erguido.',
      'Eleva las manos en arco hacia adelante y arriba hasta la altura del esternón superior.',
      'Sostén la contracción un segundo antes de descender lentamente sin balancear el torso.'
    ],
    'cable-low-to-high-fly',
    NULL
  ),
  (
    NULL,
    'Press de Pecho Unilateral en Polea',
    'Cable Standing Single Arm Chest Press',
    ARRAY['press pecho un brazo polea', 'press unilateral cable', 'press de pie pecho'],
    ARRAY['single arm cable chest press', 'one arm cable press'],
    'cable',
    'weight_reps',
    'Pecho',
    ARRAY['Core', 'Tríceps'],
    'Polea media',
    ARRAY[
      'Colócate en postura escalonada para resistir la rotación del torso generada por el cable.',
      'Empuja el agarre hacia adelante en línea horizontal manteniendo la cadera cuadrada.',
      'Controla el retorno hasta sentir estiramiento en el pecho del lado que trabaja.'
    ],
    'cable-standing-single-arm-chest-press',
    NULL
  ),

  -- ============================================================================
  -- GRUPO 2: Espalda y Trapecio — Gimnasio (13–29)
  -- ============================================================================
  (
    NULL,
    'Remo Seal con Barra',
    'Seal Row',
    ARRAY['seal row', 'remo tumbado en banco', 'remo estricto con barra'],
    ARRAY['bench supported barbell row', 'prone barbell row'],
    'barbell',
    'weight_reps',
    'Espalda',
    ARRAY['Trapecio', 'Bíceps'],
    'Barra y banco elevado',
    ARRAY[
      'Acuéstate boca abajo sobre el banco elevado dejando el pecho firme durante toda la serie.',
      'Tira de la barra hacia el abdomen alto sin despegar el esternón del acolchado.',
      'Baja hasta estirar completamente los brazos permitiendo la protracción escapular.'
    ],
    'seal-row',
    NULL
  ),
  (
    NULL,
    'Remo Yates con Barra',
    'Yates Row',
    ARRAY['yates row', 'remo dorian yates', 'remo a 45 grados'],
    ARRAY['barbell yates row', 'reverse grip bent over row'],
    'barbell',
    'weight_reps',
    'Espalda',
    ARRAY['Trapecio', 'Bíceps'],
    'Barra olímpica',
    ARRAY[
      'Inclina el torso algo más de 45° manteniendo la espalda baja neutra y el abdomen firme.',
      'Lleva la barra rozando los muslos hacia la cadera retrayendo fuerte las escápulas.',
      'Evita encoger los hombros o impulsarte con las piernas al iniciar cada repetición.'
    ],
    'yates-row',
    NULL
  ),
  (
    NULL,
    'Remo Landmine a Un Brazo',
    'Barbell Landmine Row',
    ARRAY['remo landmine unilateral', 'remo punta de barra', 'remo a una mano barra'],
    ARRAY['landmine single arm row', 'meadows row alternative'],
    'barbell',
    'weight_reps',
    'Espalda',
    ARRAY['Bíceps', 'Core'],
    'Barra anclada en landmine',
    ARRAY[
      'Inclina el torso en bisagra de cadera junto al extremo cargado de la barra.',
      'Tira llevando el codo hacia la cadera manteniendo los hombros nivelados.',
      'Estira el brazo abajo sin dejar que el torso gire excesivamente.'
    ],
    'barbell-landmine-row',
    NULL
  ),
  (
    NULL,
    'Pullover con Barra en Banco',
    'Barbell Pullover',
    ARRAY['pullover barra', 'pull over con barra', 'estiramiento dorsal con barra'],
    ARRAY['lying barbell pullover', 'bench barbell pullover'],
    'barbell',
    'weight_reps',
    'Espalda',
    ARRAY['Pecho', 'Tríceps'],
    'Barra y banco plano',
    ARRAY[
      'Sujeta la barra con agarre estrecho sobre el pecho manteniendo los codos casi rectos.',
      'Lleva la barra hacia atrás de la cabeza con control sin arquear en exceso las costillas.',
      'Vuelve a traerla sobre el esternón tirando desde los dorsales y no desde las muñecas.'
    ],
    'barbell-pullover',
    NULL
  ),
  (
    NULL,
    'Encogimientos con Barra',
    'Barbell Shrug',
    ARRAY['encogimiento trapecio barra', 'shrugs con barra', 'trapecio barra'],
    ARRAY['barbell shrugs', 'standing barbell shrug'],
    'barbell',
    'weight_reps',
    'Trapecio',
    ARRAY['Antebrazos'],
    'Barra olímpica',
    ARRAY[
      'Mantén los brazos completamente extendidos y la mirada neutra al frente.',
      'Eleva los hombros en línea recta hacia las orejas sin rotarlos en círculo.',
      'Pausa un segundo arriba y desciende de forma lenta hasta estirar el trapecio superior.'
    ],
    'barbell-shrug',
    NULL
  ),
  (
    NULL,
    'Encogimientos con Barra Hexagonal',
    'Trap Bar Shrug',
    ARRAY['shrugs trap bar', 'encogimiento barra hexagonal', 'trapecio barra hexagonal'],
    ARRAY['hex bar shrug', 'trap bar shrugs'],
    'barbell',
    'weight_reps',
    'Trapecio',
    ARRAY['Antebrazos'],
    'Barra hexagonal (Trap Bar)',
    ARRAY[
      'Colócate en el centro de la barra y sujeta los agarres neutros con el tronco erguido.',
      'Eleva las escápulas verticalmente contrayendo la parte alta del trapecio.',
      'Controla el descenso manteniendo la columna alineada y los codos extendidos.'
    ],
    'trap-bar-shrug',
    NULL
  ),
  (
    NULL,
    'Remo con Pecho Apoyado con Mancuernas',
    'Chest-Supported Dumbbell Row',
    ARRAY['remo pecho apoyado', 'remo banco inclinado mancuernas', 'remo apoyado'],
    ARRAY['incline chest supported row', 'db chest supported row'],
    'dumbbell',
    'weight_reps',
    'Espalda',
    ARRAY['Trapecio', 'Bíceps'],
    'Mancuernas y banco inclinado',
    ARRAY[
      'Apoya el pecho firme contra el respaldo inclinado a unos 30°–45°.',
      'Tira llevando los codos hacia atrás y ligeramente hacia afuera según la zona objetivo.',
      'Deja que los hombros desciendan suavemente abajo antes de iniciar la siguiente repetición.'
    ],
    'chest-supported-dumbbell-row',
    NULL
  ),
  (
    NULL,
    'Remo Inclinado Neutro con Mancuernas',
    'Bent Over Two-Dumbbell Row Palms In',
    ARRAY['remo bilateral neutro mancuernas', 'remo inclinado palmas enfrentadas', 'remo dos mancuernas'],
    ARRAY['bent over neutral db row', 'two arm dumbbell row'],
    'dumbbell',
    'weight_reps',
    'Espalda',
    ARRAY['Trapecio', 'Bíceps'],
    'Mancuernas',
    ARRAY[
      'Mantén una bisagra de cadera estable con la espalda plana y la mirada al suelo.',
      'Tira de ambas mancuernas hacia la cadera con las palmas mirándose entre sí.',
      'Aprieta los dorsales arriba sin elevar el torso ni redondear la zona lumbar.'
    ],
    'bent-over-two-dumbbell-row-palms-in',
    NULL
  ),
  (
    NULL,
    'Remo en Barra T con Pecho Apoyado',
    'Chest-Supported T-Bar Row',
    ARRAY['remo barra t apoyado', 't-bar row máquina', 'remo en t con apoyo'],
    ARRAY['t-bar row', 'chest supported t bar'],
    'machine',
    'weight_reps',
    'Espalda',
    ARRAY['Trapecio', 'Bíceps'],
    'Máquina de remo en barra T',
    ARRAY[
      'Pega el pecho al soporte y elige el agarre neutro o prono según tu enfoque dorsal o medio.',
      'Conduce el movimiento con los codos apretando las escápulas al final del tirón.',
      'Controla la bajada completa para aprovechar el estiramiento de la espalda alta.'
    ],
    'chest-supported-t-bar-row',
    NULL
  ),
  (
    NULL,
    'Remo en Máquina Agarre Neutro',
    'Machine Neutral Row',
    ARRAY['remo neutro máquina', 'remo sentado máquina', 'remo espalda máquina'],
    ARRAY['seated neutral row machine', 'neutral grip machine row'],
    'machine',
    'weight_reps',
    'Espalda',
    ARRAY['Bíceps', 'Trapecio'],
    'Máquina de remo',
    ARRAY[
      'Ajusta el asiento y el soporte de pecho para mantener la columna recta.',
      'Tira manteniendo las palmas enfrentadas y los codos cerca del costado.',
      'Evita despegar el pecho del apoyo al acercarte al fallo muscular.'
    ],
    'machine-neutral-row',
    NULL
  ),
  (
    NULL,
    'Remo Alto en Máquina',
    'Hammer Strength High Row',
    ARRAY['remo alto hammer', 'high row máquina', 'jalón inclinado máquina'],
    ARRAY['high row machine', 'plate loaded high row'],
    'machine',
    'weight_reps',
    'Espalda',
    ARRAY['Bíceps', 'Trapecio'],
    'Máquina Hammer Strength High Row',
    ARRAY[
      'Asegura los muslos bajo los rodillos y extiende los brazos por completo arriba.',
      'Dirige los codos hacia abajo y atrás apretando los dorsales al final del arco.',
      'Controla el regreso sin encoger los hombros ni despegar la cadera.'
    ],
    'hammer-strength-high-row',
    NULL
  ),
  (
    NULL,
    'Pullover Dorsal en Máquina',
    'Machine Lat Pullover',
    ARRAY['pullover en máquina', 'nautilus pullover', 'dorsal máquina pullover'],
    ARRAY['lat pullover machine', 'seated pullover machine'],
    'machine',
    'weight_reps',
    'Espalda',
    ARRAY['Core', 'Tríceps'],
    'Máquina de pullover',
    ARRAY[
      'Fija el cinturón y coloca los codos sobre los rodillos alineados con el eje de la máquina.',
      'Desciende los brazos en arco hasta llevar los codos junto a la cintura.',
      'Sube con control permitiendo un estiramiento progresivo sin arquear la lumbar.'
    ],
    'machine-lat-pullover',
    NULL
  ),
  (
    NULL,
    'Jalón con Brazos Rectos en Polea',
    'Straight-Arm Lat Pulldown',
    ARRAY['jalón brazos rectos', 'pullover en polea barra', 'extensión dorsal polea'],
    ARRAY['straight arm pulldown', 'cable pullover bar'],
    'cable',
    'weight_reps',
    'Espalda',
    ARRAY['Core', 'Tríceps'],
    'Polea alta con barra recta',
    ARRAY[
      'Inclina levemente el torso con el abdomen firme y los brazos casi completamente estirados.',
      'Baja la barra hacia los muslos contrayendo los dorsales sin flexionar los codos.',
      'Devuelve la barra hacia arriba con control hasta estirar bien la espalda alta.'
    ],
    'straight-arm-lat-pulldown',
    NULL
  ),
  (
    NULL,
    'Pullover en Polea con Cuerda',
    'Cable Rope Pullover',
    ARRAY['pullover cuerda polea', 'jalón cuerda brazos rectos', 'dorsal con cuerda'],
    ARRAY['rope straight arm pulldown', 'rope cable pullover'],
    'cable',
    'weight_reps',
    'Espalda',
    ARRAY['Core'],
    'Polea alta con cuerda',
    ARRAY[
      'Da un paso atrás para mantener tensión constante desde el inicio del movimiento.',
      'Separa ligeramente la cuerda al llegar a los costados de la cadera para acortar más el dorsal.',
      'Regresa despacio controlando el estiramiento sin perder la postura de la columna.'
    ],
    'cable-rope-pullover',
    NULL
  ),
  (
    NULL,
    'Jalón Unilateral en Polea',
    'Single-Arm Lat Pulldown',
    ARRAY['jalón a una mano', 'pulldown unilateral polea', 'dorsal unilateral'],
    ARRAY['one arm lat pulldown', 'unilateral cable pulldown'],
    'cable',
    'weight_reps',
    'Espalda',
    ARRAY['Bíceps', 'Core'],
    'Polea alta con agarre individual',
    ARRAY[
      'Alinea el brazo con la dirección del cable e inicia deprimiendo el hombro del lado activo.',
      'Lleva el codo hacia la cadera permitiendo un rango natural de la escápula.',
      'Evita inclinar excesivamente el tronco hacia el lado opuesto para ganar impulso.'
    ],
    'single-arm-lat-pulldown',
    NULL
  ),
  (
    NULL,
    'Jalón Agarre Neutro en Polea',
    'Neutral-Grip Lat Pulldown',
    ARRAY['jalón agarre neutro', 'jalón triángulo v', 'jalón cerrado neutro'],
    ARRAY['close neutral lat pulldown', 'v-bar lat pulldown'],
    'cable',
    'weight_reps',
    'Espalda',
    ARRAY['Bíceps'],
    'Polea alta con agarre en V',
    ARRAY[
      'Sujeta el agarre neutro con las palmas enfrentadas y bloquea los muslos bajo el soporte.',
      'Inclina ligeramente la espalda atrás y tira del triangulo hacia la parte alta del pecho.',
      'Estira completamente arriba en cada repetición controlando la fase excéntrica.'
    ],
    'neutral-grip-lat-pulldown',
    NULL
  ),
  (
    NULL,
    'Remo Unilateral Neutro en Polea',
    'Cable Single Arm Neutral Grip Row',
    ARRAY['remo a un brazo en polea', 'remo unilateral cable neutro', 'remo una mano'],
    ARRAY['single arm cable row', 'one arm neutral cable row'],
    'cable',
    'weight_reps',
    'Espalda',
    ARRAY['Bíceps', 'Core'],
    'Polea media con agarre D',
    ARRAY[
      'Sujeta el estribo con agarre neutro y estabiliza el tronco evitando rotaciones bruscas.',
      'Lleva el codo pegado al costado hasta situar la mano junto a las costillas bajas.',
      'Extiende por completo hacia el frente dejando que la escápula se estire con control.'
    ],
    'cable-single-arm-neutral-grip-row',
    NULL
  ),

  -- ============================================================================
  -- GRUPO 3: Hombros — Gimnasio (30–41)
  -- ============================================================================
  (
    NULL,
    'Remo al Mentón con Barra',
    'Barbell Upright Row',
    ARRAY['remo al cuello barra', 'remo vertical con barra', 'upright row'],
    ARRAY['upright row barbell', 'standing upright row'],
    'barbell',
    'weight_reps',
    'Hombros',
    ARRAY['Trapecio', 'Bíceps'],
    'Barra olímpica',
    ARRAY[
      'Usa un agarre ligeramente más abierto que los hombros para mayor comodidad articular.',
      'Sube guiando con los codos hacia los lados hasta la altura del pecho alto sin forzar.',
      'Controla el descenso pegando la barra al cuerpo y sin balancear la cadera.'
    ],
    'barbell-upright-row',
    NULL
  ),
  (
    NULL,
    'Press Landmine a Dos Manos',
    'Landmine Press',
    ARRAY['press landmine bilateral', 'press diagonal barra', 'landmine hombro'],
    ARRAY['two hand landmine press', 'standing landmine press'],
    'barbell',
    'weight_reps',
    'Hombros',
    ARRAY['Pecho', 'Tríceps', 'Core'],
    'Barra anclada en landmine',
    ARRAY[
      'Sostén el extremo de la barra frente al pecho manteniendo glúteos y abdomen firmes.',
      'Empuja siguiendo el arco diagonal hacia arriba sin hiperextender la zona lumbar.',
      'Regresa con control hasta acercar la barra al esternón superior.'
    ],
    'landmine-press',
    NULL
  ),
  (
    NULL,
    'Press Landmine Unilateral',
    'Single-Arm Landmine Press',
    ARRAY['press landmine a un brazo', 'press unilateral barra', 'landmine one arm'],
    ARRAY['one arm landmine press', 'unilateral landmine press'],
    'barbell',
    'weight_reps',
    'Hombros',
    ARRAY['Core', 'Tríceps'],
    'Barra anclada en landmine',
    ARRAY[
      'Colócate en postura escalonada con el pie opuesto adelantado y el tronco recto.',
      'Presiona con un brazo manteniendo los hombros cuadrados y el core anti-rotación.',
      'Baja con control hasta que la mano vuelva al nivel del hombro.'
    ],
    'single-arm-landmine-press',
    NULL
  ),
  (
    NULL,
    'Thruster con Barra',
    'Barbell Thruster',
    ARRAY['thruster', 'sentadilla con press barra', 'thruster olímpico'],
    ARRAY['barbell thrusters', 'front squat to press'],
    'barbell',
    'weight_reps',
    'Hombros',
    ARRAY['Cuádriceps', 'Glúteos', 'Core'],
    'Barra olímpica',
    ARRAY[
      'Sostén la barra en posición de rack frontal con los codos altos durante la sentadilla.',
      'Sube con empuje de piernas continuo y transfiere ese impulso para presionar arriba.',
      'Bloquea la barra alineada sobre la cabeza y vuelve al apoyo frontal con control.'
    ],
    'barbell-thruster',
    NULL
  ),
  (
    NULL,
    'Press de Hombros de Pie con Mancuernas',
    'Standing Dumbbell Press',
    ARRAY['press militar de pie mancuernas', 'press hombro parado', 'standing db press'],
    ARRAY['standing dumbbell overhead press', 'standing db shoulder press'],
    'dumbbell',
    'weight_reps',
    'Hombros',
    ARRAY['Tríceps', 'Core'],
    'Mancuernas',
    ARRAY[
      'Aprieta glúteos y abdomen para evitar arquear la espalda al levantar las mancuernas.',
      'Sitúa los codos unos 30° por delante del plano del cuerpo al iniciar el empuje.',
      'Empuja verticalmente hasta extender arriba y regresa con control hasta los hombros.'
    ],
    'standing-dumbbell-press',
    NULL
  ),
  (
    NULL,
    'Elevaciones Frontales con Mancuernas',
    'Dumbbell Front Raise',
    ARRAY['elevación frontal mancuernas', 'vuelos frontales', 'hombro frontal'],
    ARRAY['front raise dumbbell', 'db front raise'],
    'dumbbell',
    'weight_reps',
    'Hombros',
    ARRAY['Trapecio'],
    'Mancuernas',
    ARRAY[
      'Mantén el torso quieto evitando balanceos de cadera para iniciar la subida.',
      'Eleva las mancuernas al frente hasta la altura de los hombros con codos casi rectos.',
      'Baja lentamente resistiendo la gravedad para sostener tensión en el deltoides anterior.'
    ],
    'dumbbell-front-raise',
    NULL
  ),
  (
    NULL,
    'Pájaros Inclinados con Mancuernas',
    'Dumbbell Rear Delt Fly',
    ARRAY['pájaros mancuernas', 'elevaciones posteriores', 'vuelos posteriores'],
    ARRAY['bent over rear delt fly', 'reverse dumbbell fly'],
    'dumbbell',
    'weight_reps',
    'Hombros',
    ARRAY['Espalda', 'Trapecio'],
    'Mancuernas',
    ARRAY[
      'Inclina el torso casi paralelo al suelo manteniendo la columna neutra.',
      'Abre los brazos hacia los lados liderando con los codos y enfocando el deltoides posterior.',
      'Evita encoger el cuello y controla la bajada sin golpear las mancuernas.'
    ],
    'dumbbell-rear-delt-fly',
    NULL
  ),
  (
    NULL,
    'Pájaros con Pecho Apoyado en Banco',
    'Dumbbell Laying Reverse Fly',
    ARRAY['vuelos posteriores en banco', 'rear delt banco inclinado', 'pájaros apoyados'],
    ARRAY['chest supported reverse fly', 'incline bench rear delt fly'],
    'dumbbell',
    'weight_reps',
    'Hombros',
    ARRAY['Espalda', 'Trapecio'],
    'Mancuernas y banco inclinado',
    ARRAY[
      'Apoya el pecho boca abajo en un banco inclinado para eliminar la fatiga lumbar.',
      'Eleva las mancuernas en arco lateral con ligera flexión de codos.',
      'Pausa arriba sintiendo el hombro posterior antes de descender lentamente.'
    ],
    'dumbbell-laying-reverse-fly',
    NULL
  ),
  (
    NULL,
    'Pec Deck Inverso (Deltoides Posterior)',
    'Reverse Pec Deck',
    ARRAY['pec deck invertido', 'mariposa inversa', 'hombro posterior máquina'],
    ARRAY['rear delt machine fly', 'reverse fly machine'],
    'machine',
    'weight_reps',
    'Hombros',
    ARRAY['Espalda', 'Trapecio'],
    'Máquina Pec Deck',
    ARRAY[
      'Ajusta el asiento de modo que las manos queden a la altura exacta de los hombros.',
      'Abre los brazos empujando hacia atrás manteniendo los codos estables.',
      'Controla el cierre lento para no perder tensión ni redondear los hombros.'
    ],
    'reverse-pec-deck',
    NULL
  ),
  (
    NULL,
    'Press Militar en Máquina de Discos',
    'Machine Plate Loaded Front Military Press',
    ARRAY['press hombro máquina discos', 'press militar máquina', 'hombro hammer'],
    ARRAY['plate loaded shoulder press', 'machine military press'],
    'machine',
    'weight_reps',
    'Hombros',
    ARRAY['Tríceps'],
    'Máquina de press de hombro con discos',
    ARRAY[
      'Regula el asiento para que los agarres inicien a la altura del mentón o las orejas.',
      'Empuja con la espalda pegada al respaldo sin encoger el cuello al llegar arriba.',
      'Desciende suavemente manteniendo el recorrido guiado bajo control.'
    ],
    'machine-plate-loaded-front-military-press',
    NULL
  ),
  (
    NULL,
    'Elevación Lateral Unilateral en Polea Baja',
    'Cable Low Single Arm Lateral Raise',
    ARRAY['lateral polea a una mano', 'vuelos laterales en polea', 'hombro lateral cable'],
    ARRAY['single arm cable lateral raise', 'cable lateral raise'],
    'cable',
    'weight_reps',
    'Hombros',
    ARRAY['Trapecio'],
    'Polea baja con agarre D',
    ARRAY[
      'Sujeta el agarre pasando el cable por delante o por detrás de la cadera para máxima tensión.',
      'Eleva el brazo en plano escapular hasta la altura del hombro sin encoger el trapecio.',
      'Controla la bajada frenando antes de que la polea toque las placas.'
    ],
    'cable-low-single-arm-lateral-raise',
    NULL
  ),
  (
    NULL,
    'Rotación Externa de Hombro en Polea',
    'Cable External Rotation',
    ARRAY['rotadores externos polea', 'manguito rotador cable', 'rotación externa hombro'],
    ARRAY['cable rotator cuff rotation', 'external rotation cable'],
    'cable',
    'weight_reps',
    'Hombros',
    ARRAY['Espalda'],
    'Polea a altura del codo',
    ARRAY[
      'Pega el codo a un costado formando un ángulo de 90° con el antebrazo.',
      'Gira la mano hacia afuera sin separar el codo del cuerpo ni rotar el torso.',
      'Utiliza carga ligera y controla el retorno para fortalecer el manguito rotador.'
    ],
    'cable-external-rotation',
    NULL
  ),

  -- ============================================================================
  -- GRUPO 4: Bíceps, Tríceps y Antebrazos — Gimnasio (42–61)
  -- ============================================================================
  (
    NULL,
    'Curl de Arrastre con Barra (Drag Curl)',
    'Barbell Drag Curl',
    ARRAY['drag curl barra', 'curl arrastrado', 'bíceps drag curl'],
    ARRAY['drag curl', 'barbell drag curls'],
    'barbell',
    'weight_reps',
    'Bíceps',
    ARRAY['Antebrazos'],
    'Barra olímpica o recta',
    ARRAY[
      'Lleva los codos hacia atrás mientras deslizas la barra pegada al abdomen y pecho.',
      'Mantén las muñecas firmes y evita adelantar los hombros.',
      'Aprieta el pico del bíceps arriba y baja siguiendo la misma trayectoria pegada al cuerpo.'
    ],
    'barbell-drag-curl',
    NULL
  ),
  (
    NULL,
    'Curl Inverso con Barra',
    'Reverse Grip Barbell Curl',
    ARRAY['curl prono con barra', 'curl invertido barra', 'braquiorradial barra'],
    ARRAY['reverse barbell curl', 'pronated barbell curl'],
    'barbell',
    'weight_reps',
    'Antebrazos',
    ARRAY['Bíceps'],
    'Barra recta o barra Z',
    ARRAY[
      'Agarra la barra con las palmas hacia abajo al ancho de los hombros.',
      'Mantén los codos fijos a los costados al flexionar los brazos sin balancear la espalda.',
      'Controla la bajada para trabajar de lleno los antebrazos y el músculo braquial.'
    ],
    'reverse-grip-barbell-curl',
    NULL
  ),
  (
    NULL,
    'Curl Predicador Inverso con Barra Z',
    'EZ Bar Reverse Preacher Curl',
    ARRAY['predicador inverso barra z', 'curl scott prono', 'braquial predicador'],
    ARRAY['reverse preacher curl ez bar', 'ez reverse scott curl'],
    'barbell',
    'weight_reps',
    'Bíceps',
    ARRAY['Antebrazos'],
    'Barra Z y banco predicador',
    ARRAY[
      'Apoya toda la parte posterior de los brazos en el cojín con agarre prono.',
      'Sube con muñecas rectas y firmes evitando despegar los codos del soporte.',
      'Desciende lento frenando justo antes del bloqueo completo del codo.'
    ],
    'ez-bar-reverse-preacher-curl',
    NULL
  ),
  (
    NULL,
    'Curl de Muñeca con Barra',
    'Barbell Wrist Curl',
    ARRAY['flexión de muñeca barra', 'curl antebrazo barra', 'antebrazo sentado'],
    ARRAY['wrist curl barbell', 'seated barbell wrist curl'],
    'barbell',
    'weight_reps',
    'Antebrazos',
    '{}'::text[],
    'Barra recta y banco plano',
    ARRAY[
      'Apoya los antebrazos sobre los muslos o el banco dejando las muñecas libres con palmas arriba.',
      'Deja rodar suavemente la barra hacia los dedos para lograr extensión completa.',
      'Flexiona las muñecas hacia arriba contrayendo los flexores sin levantar los codos.'
    ],
    'barbell-wrist-curl',
    NULL
  ),
  (
    NULL,
    'Curl Inclinado con Mancuernas',
    'Dumbbell Incline Curl',
    ARRAY['curl banco inclinado', 'curl cabeza larga bíceps', 'incline curl'],
    ARRAY['incline dumbbell curl', 'seated incline curl'],
    'dumbbell',
    'weight_reps',
    'Bíceps',
    ARRAY['Antebrazos'],
    'Mancuernas y banco inclinado',
    ARRAY[
      'Ajusta el banco a 45°–60° dejando que los brazos cuelguen verticalmente por detrás del torso.',
      'Curléa supinando la muñeca sin adelantar los codos durante la subida.',
      'Baja despacio sintiendo el estiramiento de la cabeza larga del bíceps.'
    ],
    'dumbbell-incline-curl',
    NULL
  ),
  (
    NULL,
    'Curl Martillo Inclinado con Mancuernas',
    'Dumbbell Incline Hammer Curl',
    ARRAY['martillo banco inclinado', 'incline hammer curl', 'curl neutro inclinado'],
    ARRAY['incline hammer curl', 'seated incline hammer curl'],
    'dumbbell',
    'weight_reps',
    'Bíceps',
    ARRAY['Antebrazos'],
    'Mancuernas y banco inclinado',
    ARRAY[
      'Mantén las palmas enfrentadas durante todo el recorrido apoyando bien la espalda.',
      'Flexiona únicamente los codos evitando balanceos de hombros.',
      'Controla el descenso completo hasta estirar el brazo sin bloquear de golpe.'
    ],
    'dumbbell-incline-hammer-curl',
    NULL
  ),
  (
    NULL,
    'Curl Concentrado con Mancuerna',
    'Dumbbell Concentration Curl',
    ARRAY['curl concentración', 'curl apoyado en muslo', 'bíceps concentrado'],
    ARRAY['concentration curl', 'seated concentration curl'],
    'dumbbell',
    'weight_reps',
    'Bíceps',
    ARRAY['Antebrazos'],
    'Mancuerna y banco plano',
    ARRAY[
      'Apoya la parte posterior del brazo contra la cara interna del muslo.',
      'Sube la mancuerna en un recorrido estricto girando ligeramente el meñique hacia arriba.',
      'Pausa en la contracción máxima y desciende sin despegar el codo de la pierna.'
    ],
    'dumbbell-concentration-curl',
    NULL
  ),
  (
    NULL,
    'Curl Predicador con Mancuernas',
    'Dumbbell Preacher Curl',
    ARRAY['curl scott mancuernas', 'predicador con mancuerna', 'preacher curl db'],
    ARRAY['db preacher curl', 'scott curl dumbbell'],
    'dumbbell',
    'weight_reps',
    'Bíceps',
    ARRAY['Antebrazos'],
    'Mancuernas y banco predicador',
    ARRAY[
      'Fija ambos brazos sobre el acolchado del banco evitando despegar las axilas.',
      'Sube manteniendo las palmas hacia arriba y los hombros estables.',
      'Baja de forma pausada conservando tensión en los bíceps al acercarte abajo.'
    ],
    'dumbbell-preacher-curl',
    NULL
  ),
  (
    NULL,
    'Extensión de Muñeca con Mancuernas',
    'Dumbbell Wrist Extension',
    ARRAY['curl inverso muñeca', 'extensión antebrazo mancuerna', 'extensores muñeca'],
    ARRAY['reverse wrist curl dumbbell', 'db wrist extension'],
    'dumbbell',
    'weight_reps',
    'Antebrazos',
    '{}'::text[],
    'Mancuernas y banco plano',
    ARRAY[
      'Apoya los antebrazos sobre el banco con las palmas mirando hacia abajo.',
      'Eleva el dorso de las manos sin despegar los antebrazos de la superficie.',
      'Controla la bajada para equilibrar la fuerza de los extensores del antebrazo.'
    ],
    'dumbbell-wrist-extension',
    NULL
  ),
  (
    NULL,
    'Curl Predicador en Máquina',
    'Machine Preacher Curl',
    ARRAY['curl bíceps en máquina', 'predicador máquina', 'scott máquina'],
    ARRAY['preacher curl machine', 'seated bicep curl machine'],
    'machine',
    'weight_reps',
    'Bíceps',
    ARRAY['Antebrazos'],
    'Máquina de curl predicador',
    ARRAY[
      'Regula el asiento para que las axilas encajen cómodamente sobre el borde superior del pad.',
      'Flexiona de forma continua sin impulsarte con el pecho ni levantar los glúteos.',
      'Regresa despacio sin dejar caer la carga al final del movimiento.'
    ],
    'machine-preacher-curl',
    NULL
  ),
  (
    NULL,
    'Curl Bayesiano en Polea',
    'Bayesian Curl',
    ARRAY['curl bayesian', 'curl polea de espaldas', 'curl estirado polea'],
    ARRAY['bayesian cable curl', 'behind body cable curl'],
    'cable',
    'weight_reps',
    'Bíceps',
    ARRAY['Antebrazos'],
    'Polea baja con agarre D',
    ARRAY[
      'Colócate de espaldas a la polea baja dando un paso adelante para llevar el brazo atrás.',
      'Flexiona el codo manteniendo el brazo alineado detrás del costado.',
      'Aprovecha el estiramiento inicial controlando la fase excéntrica en 2 a 3 segundos.'
    ],
    'bayesian-curl',
    NULL
  ),
  (
    NULL,
    'Curl con Barra en Polea Baja',
    'Cable Bar Curl',
    ARRAY['curl barra polea', 'bíceps polea barra', 'curl cable recto'],
    ARRAY['standing cable barbell curl', 'cable ez bar curl'],
    'cable',
    'weight_reps',
    'Bíceps',
    ARRAY['Antebrazos'],
    'Polea baja con barra recta o Z',
    ARRAY[
      'Párate firme con el abdomen activo manteniendo los codos junto a las costillas.',
      'Tira de la barra hacia los hombros aprovechando la tensión constante del cable.',
      'Baja con control sin dejar que la polea arrastre los brazos hacia adelante.'
    ],
    'cable-bar-curl',
    NULL
  ),
  (
    NULL,
    'Curl Martillo con Cuerda en Polea',
    'Cable Rope Hammer Curl',
    ARRAY['curl martillo cuerda', 'martillo en polea baja', 'rope hammer curl'],
    ARRAY['rope hammer curl', 'cable hammer curl'],
    'cable',
    'weight_reps',
    'Bíceps',
    ARRAY['Antebrazos'],
    'Polea baja con cuerda',
    ARRAY[
      'Sujeta los extremos de la cuerda con agarre neutro y las muñecas alineadas.',
      'Sube manteniendo los codos fijos y abre levemente la cuerda al acercarte a los hombros.',
      'Desciende lento sosteniendo la tensión del cable en todo el rango.'
    ],
    'cable-rope-hammer-curl',
    NULL
  ),
  (
    NULL,
    'JM Press con Barra',
    'JM Press',
    ARRAY['jm press', 'press jm tríceps', 'press cerrado rompecráneos'],
    ARRAY['barbell jm press', 'jm bench press'],
    'barbell',
    'weight_reps',
    'Tríceps',
    ARRAY['Pecho'],
    'Barra olímpica y banco plano',
    ARRAY[
      'Utiliza un agarre cerrado con los codos apuntando hacia adelante.',
      'Combina la trayectoria de press cerrado y extensión bajando la barra sobre el cuello/barbilla.',
      'Empuja con los tríceps manteniendo las muñecas estables y la espalda firme.'
    ],
    'jm-press',
    NULL
  ),
  (
    NULL,
    'Rompecráneos Plano con Mancuernas',
    'Dumbbell Skullcrusher',
    ARRAY['press francés plano mancuernas', 'skullcrusher mancuernas', 'extensión tríceps tumbado'],
    ARRAY['lying dumbbell triceps extension', 'db skull crusher'],
    'dumbbell',
    'weight_reps',
    'Tríceps',
    '{}'::text[],
    'Mancuernas y banco plano',
    ARRAY[
      'Inclina ligeramente los húmeros hacia atrás para sostener tensión en el tríceps.',
      'Flexiona solo los codos bajando las mancuernas junto a las sienes con control.',
      'Extiende manteniendo los codos estables sin abrirlos hacia los lados.'
    ],
    'dumbbell-skullcrusher',
    NULL
  ),
  (
    NULL,
    'Extensión de Tríceps Trasnuca Sentado',
    'Dumbbell Seated Overhead Tricep Extension',
    ARRAY['copa tríceps sentado', 'extensión overhead mancuerna', 'tríceps trasnuca'],
    ARRAY['seated overhead dumbbell extension', 'overhead tricep extension'],
    'dumbbell',
    'weight_reps',
    'Tríceps',
    '{}'::text[],
    'Mancuerna y banco con respaldo',
    ARRAY[
      'Apoya la espalda recta y sujeta la mancuerna por encima de la cabeza.',
      'Desciende flexionando los codos para estirar la cabeza larga del tríceps sin arquear la lumbar.',
      'Extiende hacia el techo manteniendo los codos cerca de la cabeza.'
    ],
    'dumbbell-seated-overhead-tricep-extension',
    NULL
  ),
  (
    NULL,
    'Extensión de Tríceps Unilateral Trasnuca',
    'Single-Arm Tricep Extension',
    ARRAY['copa a una mano', 'extensión tríceps un brazo', 'tríceps overhead unilateral'],
    ARRAY['single arm overhead tricep extension', 'one arm db extension'],
    'dumbbell',
    'weight_reps',
    'Tríceps',
    '{}'::text[],
    'Mancuerna y banco con respaldo',
    ARRAY[
      'Mantén el brazo activo pegado cerca de la oreja durante toda la repetición.',
      'Baja la mancuerna detrás de la cabeza hasta notar un estiramiento cómodo y seguro.',
      'Extiende el codo con control sin inclinar el tronco hacia el lado opuesto.'
    ],
    'single-arm-tricep-extension',
    NULL
  ),
  (
    NULL,
    'Extensión de Tríceps en Máquina',
    'Machine Tricep Extension',
    ARRAY['tríceps en máquina', 'extensión sentado tríceps', 'máquina extensión codos'],
    ARRAY['seated tricep extension machine', 'triceps machine'],
    'machine',
    'weight_reps',
    'Tríceps',
    '{}'::text[],
    'Máquina de extensión de tríceps',
    ARRAY[
      'Apoya los codos alineados con el eje de giro y fija el pecho contra el soporte.',
      'Extiende los brazos de forma continua hasta completar la contracción de tríceps.',
      'Regresa con control evitando que el peso golpee el tope de la máquina.'
    ],
    'machine-tricep-extension',
    NULL
  ),
  (
    NULL,
    'Extensión de Tríceps con Barra en Polea',
    'Cable Bar Pushdown',
    ARRAY['pushdown barra recta', 'jalón tríceps barra', 'extensión tríceps barra'],
    ARRAY['straight bar tricep pushdown', 'cable pushdown bar'],
    'cable',
    'weight_reps',
    'Tríceps',
    '{}'::text[],
    'Polea alta con barra recta',
    ARRAY[
      'Fija los codos junto a los costados manteniendo el torso levemente inclinado hacia adelante.',
      'Empuja la barra hasta extender completamente los brazos sin despegar los hombros.',
      'Sube la barra hasta poco más de 90° en el codo conservando la tensión continua.'
    ],
    'cable-bar-pushdown',
    NULL
  ),
  (
    NULL,
    'Extensión Trasnuca con Cuerda en Polea',
    'Cable Rope Overhead Tricep Extension',
    ARRAY['extensión cuerda trasnuca', 'overhead rope extension', 'tríceps cabeza larga polea'],
    ARRAY['overhead cable rope extension', 'rope overhead extension'],
    'cable',
    'weight_reps',
    'Tríceps',
    '{}'::text[],
    'Polea alta con cuerda',
    ARRAY[
      'Sitúate de espaldas a la polea con postura escalonada para dar estabilidad al tronco.',
      'Lleva la cuerda por encima y delante de la cabeza extendiendo los codos por completo.',
      'Retorna con control buscando buen estiramiento detrás de la cabeza en cada rep.'
    ],
    'cable-rope-overhead-tricep-extension',
    NULL
  ),

  -- ============================================================================
  -- GRUPO 5: Piernas, Glúteos y Trabajo Unilateral — Gimnasio (62–84)
  -- ============================================================================
  (
    NULL,
    'Peso Muerto Sumo con Barra',
    'Sumo Deadlift',
    ARRAY['peso muerto sumo', 'sumo deadlift barra', 'despegue sumo'],
    ARRAY['barbell sumo deadlift', 'wide stance deadlift'],
    'barbell',
    'weight_reps',
    'Glúteos',
    ARRAY['Cuádriceps', 'Isquiotibiales', 'Espalda'],
    'Barra olímpica',
    ARRAY[
      'Separa ampliamente los pies con las puntas hacia afuera y toma la barra por dentro de las rodillas.',
      'Abre las rodillas hacia los lados y pega el pecho arriba eliminando la holgura de la barra.',
      'Empuja el suelo con las piernas manteniendo la barra pegada a las tibias hasta bloquear la cadera.'
    ],
    'sumo-deadlift',
    NULL
  ),
  (
    NULL,
    'Peso Muerto con Barra Hexagonal (Trap Bar)',
    'Trap Bar Deadlift',
    ARRAY['peso muerto barra hexagonal', 'trap bar deadlift', 'hex bar deadlift'],
    ARRAY['hex bar deadlift', 'neutral grip deadlift'],
    'barbell',
    'weight_reps',
    'Isquiotibiales',
    ARRAY['Glúteos', 'Cuádriceps', 'Espalda'],
    'Barra hexagonal (Trap Bar)',
    ARRAY[
      'Párate centrado dentro del marco y sujeta los agarres neutros con la espalda neutra.',
      'Activa el dorsal y empuja el suelo con fuerza alineando caderas y hombros al subir.',
      'Desciende controlando la bisagra de cadera hasta posar los discos con suavidad.'
    ],
    'trap-bar-deadlift',
    NULL
  ),
  (
    NULL,
    'Peso Muerto desde Déficit con Barra',
    'Deficit Deadlift',
    ARRAY['peso muerto déficit', 'despegue elevado', 'deadlift en plataforma'],
    ARRAY['platform deadlift', 'deficit barbell deadlift'],
    'barbell',
    'weight_reps',
    'Isquiotibiales',
    ARRAY['Glúteos', 'Espalda', 'Cuádriceps'],
    'Barra olímpica y discos/plataforma baja',
    ARRAY[
      'Súbete a un disco o plataforma firme de 2 a 5 cm manteniendo los pies bajo la barra.',
      'Mantén el tronco tenso y evita redondear la espalda baja en la posición inicial más profunda.',
      'Inicia con empuje de piernas paciente y completa el bloqueo apretando los glúteos.'
    ],
    'deficit-deadlift',
    NULL
  ),
  (
    NULL,
    'Sentadilla Zercher con Barra',
    'Zercher Squat',
    ARRAY['sentadilla zercher', 'zercher squat barra', 'sentadilla en codos'],
    ARRAY['barbell zercher squat', 'zercher squats'],
    'barbell',
    'weight_reps',
    'Cuádriceps',
    ARRAY['Glúteos', 'Core', 'Espalda'],
    'Barra olímpica y soporte',
    ARRAY[
      'Encaja la barra en el pliegue de los codos con las manos entrelazadas frente al pecho.',
      'Mantén el torso erguido y el abdomen fuertemente comprimido durante toda la bajada.',
      'Desciende con las rodillas en dirección a los pies y sube empujando el suelo firme.'
    ],
    'zercher-squat',
    NULL
  ),
  (
    NULL,
    'Sentadilla Split con Barra',
    'Barbell Split Squat',
    ARRAY['estocada fija con barra', 'sentadilla dividida barra', 'split squat'],
    ARRAY['split squat barbell', 'static barbell lunge'],
    'barbell',
    'weight_reps',
    'Cuádriceps',
    ARRAY['Glúteos', 'Core'],
    'Barra olímpica y rack',
    ARRAY[
      'Adopta una zancada amplia manteniendo ambos pies plantados durante toda la serie.',
      'Baja la rodilla trasera verticalmente hacia el suelo cuidando que la rodilla delantera no colapse.',
      'Empuja con el pie delantero para subir y completa todas las reps antes de cambiar de lado.'
    ],
    'barbell-split-squat',
    NULL
  ),
  (
    NULL,
    'Zancada Inversa con Barra',
    'Barbell Reverse Lunge',
    ARRAY['zancada atrás con barra', 'estocada inversa barra', 'reverse lunge barra'],
    ARRAY['reverse lunge barbell', 'barbell step back lunge'],
    'barbell',
    'weight_reps',
    'Cuádriceps',
    ARRAY['Glúteos', 'Isquiotibiales'],
    'Barra olímpica y rack',
    ARRAY[
      'Da un paso controlado hacia atrás aterrizando con el metatarso y el torso ligeramente erguido.',
      'Carga la mayoría del peso en la pierna delantera manteniendo la tibia estable.',
      'Empuja fuerte a través del pie delantero para regresar a la posición inicial.'
    ],
    'barbell-reverse-lunge',
    NULL
  ),
  (
    NULL,
    'Buenos Días con Barra',
    'Good Mornings',
    ARRAY['buenos días barra', 'good morning', 'bisagra de cadera con barra'],
    ARRAY['barbell good morning', 'good morning exercise'],
    'barbell',
    'weight_reps',
    'Isquiotibiales',
    ARRAY['Glúteos', 'Lumbar'],
    'Barra olímpica y rack',
    ARRAY[
      'Apoya la barra sobre los trapecios manteniendo las rodillas ligeramente flexionadas.',
      'Lleva la cadera hacia atrás con la espalda totalmente neutra hasta sentir tensión femoral.',
      'Extiende la cadera regresando a la vertical apretando glúteos sin sobreextender la lumbar.'
    ],
    'good-mornings',
    NULL
  ),
  (
    NULL,
    'Peso Muerto con Mancuernas',
    'Dumbbell Deadlift',
    ARRAY['despegue con mancuernas', 'peso muerto db', 'deadlift mancuernas'],
    ARRAY['db deadlift', 'two dumbbell deadlift'],
    'dumbbell',
    'weight_reps',
    'Isquiotibiales',
    ARRAY['Glúteos', 'Lumbar'],
    'Mancuernas',
    ARRAY[
      'Mantén las mancuernas cerca de los costados de las piernas con el dorsal activo.',
      'Empuja la cadera hacia atrás flexionando ligeramente las rodillas al descender.',
      'Sube empujando el suelo con toda la planta del pie y bloquea contrayendo glúteos.'
    ],
    'dumbbell-deadlift',
    NULL
  ),
  (
    NULL,
    'Sentadilla Split Goblet con Mancuerna',
    'Dumbbell Goblet Split Squat',
    ARRAY['split squat goblet', 'estocada estática mancuerna', 'goblet split'],
    ARRAY['goblet split squat', 'dumbbell static split squat'],
    'dumbbell',
    'weight_reps',
    'Cuádriceps',
    ARRAY['Glúteos', 'Core'],
    'Mancuerna',
    ARRAY[
      'Sostén la mancuerna vertical junto al pecho manteniendo el tronco alto y estable.',
      'Desciende suavemente llevando la rodilla trasera cerca del suelo sin golpear.',
      'Controla la subida desde el talón delantero antes de pasar a la otra pierna.'
    ],
    'dumbbell-goblet-split-squat',
    NULL
  ),
  (
    NULL,
    'Zancada Inversa con Mancuernas',
    'Dumbbell Rear Lunge',
    ARRAY['zancada atrás mancuernas', 'estocada reversa db', 'rear lunge'],
    ARRAY['dumbbell reverse lunge', 'db step back lunge'],
    'dumbbell',
    'weight_reps',
    'Cuádriceps',
    ARRAY['Glúteos'],
    'Mancuernas',
    ARRAY[
      'Sujeta las mancuernas a los costados con los hombros firmes y retrocede un paso largo.',
      'Mantén la rodilla delantera alineada con la punta del pie mientras bajas.',
      'Empuja con la pierna frontal para recuperar la bipedestación con control.'
    ],
    'dumbbell-rear-lunge',
    NULL
  ),
  (
    NULL,
    'Subida al Cajón con Mancuernas (Step-Up)',
    'Dumbbell Step-Up (Low)',
    ARRAY['step up con mancuernas', 'subida a banco', 'step-up pierna'],
    ARRAY['dumbbell step up', 'low box step up'],
    'dumbbell',
    'weight_reps',
    'Cuádriceps',
    ARRAY['Glúteos'],
    'Mancuernas y cajón/banco bajo',
    ARRAY[
      'Apoya todo el pie de trabajo sobre el cajón manteniendo el pecho erguido.',
      'Sube empujando con la pierna superior evitando impulsarte con la pierna de abajo.',
      'Desciende despacio controlando la flexión de rodilla hasta apoyar suavemente el pie libre.'
    ],
    'dumbbell-step-up-low',
    NULL
  ),
  (
    NULL,
    'Peso Muerto Rumano Unilateral con Mancuernas',
    'Single-Leg Dumbbell Romanian Deadlift',
    ARRAY['rdl unilateral mancuernas', 'peso muerto a una pierna db', 'rdl a una pierna'],
    ARRAY['single leg rdl dumbbell', 'unilateral dumbbell rdl'],
    'dumbbell',
    'weight_reps',
    'Isquiotibiales',
    ARRAY['Glúteos', 'Core'],
    'Mancuernas',
    ARRAY[
      'Apoya firme una pierna con leve flexión de rodilla mientras la libre se extiende atrás.',
      'Mantén la cadera cuadrada evitando abrir la pelvis hacia afuera al inclinar el tronco.',
      'Sube contrayendo el glúteo e isquiotibial de la pierna base sin redondear la espalda.'
    ],
    'single-leg-dumbbell-romanian-deadlift',
    NULL
  ),
  (
    NULL,
    'Peso Muerto Rumano Kickstand con Mancuernas',
    'Kickstand Dumbbell Romanian Deadlift',
    ARRAY['rdl kickstand', 'peso muerto rumano escalonado', 'kickstand rdl'],
    ARRAY['kickstand rdl', 'b-stance dumbbell rdl'],
    'dumbbell',
    'weight_reps',
    'Isquiotibiales',
    ARRAY['Glúteos'],
    'Mancuernas',
    ARRAY[
      'Apoya la punta del pie trasero levemente retrasada solo para dar equilibrio.',
      'Carga entre 80% y 90% del peso sobre la pierna delantera bajando las mancuernas pegadas al muslo.',
      'Lleva la cadera atrás hasta sentir buen estiramiento femoral y regresa con control.'
    ],
    'kickstand-dumbbell-romanian-deadlift',
    NULL
  ),
  (
    NULL,
    'Sentadilla Hack en Máquina',
    'Machine Hack Squat',
    ARRAY['hack squat', 'sentadilla hack', 'prensa hack cuádriceps'],
    ARRAY['hack squat machine', 'angled hack squat'],
    'machine',
    'weight_reps',
    'Cuádriceps',
    ARRAY['Glúteos'],
    'Máquina Hack Squat',
    ARRAY[
      'Mantén espalda alta, cabeza y zona sacra completamente apoyadas en el respaldo.',
      'Desciende de forma profunda y controlada dejando que las rodillas avancen sobre los pies.',
      'Empuja con toda la planta del pie sin bloquear violentamente las rodillas arriba.'
    ],
    'machine-hack-squat',
    NULL
  ),
  (
    NULL,
    'Sentadilla en Máquina Smith',
    'Smith Machine Squat',
    ARRAY['sentadilla smith', 'sentadilla multipower', 'squat multipower'],
    ARRAY['smith squat', 'guided barbell squat'],
    'machine',
    'weight_reps',
    'Cuádriceps',
    ARRAY['Glúteos'],
    'Máquina Smith',
    ARRAY[
      'Coloca los pies ligeramente adelantados bajo la trayectoria vertical de la barra.',
      'Desciende manteniendo el pecho erguido y el control total del abdomen.',
      'Sube empujando el suelo con estabilidad constante sin despegar los talones.'
    ],
    'smith-machine-squat',
    NULL
  ),
  (
    NULL,
    'Peso Muerto Rumano Sumo en Smith',
    'Smith Machine Sumo Romanian Deadlift',
    ARRAY['rdl sumo smith', 'peso muerto sumo multipower', 'glúteos en smith'],
    ARRAY['smith sumo rdl', 'wide stance smith rdl'],
    'machine',
    'weight_reps',
    'Glúteos',
    ARRAY['Isquiotibiales'],
    'Máquina Smith',
    ARRAY[
      'Adopta una postura ancha con puntas hacia afuera sosteniendo la barra frente a los muslos.',
      'Empuja la cadera bien atrás deslizando la barra con rodillas casi fijas.',
      'Extiende apretando los glúteos al volver arriba sin arquear la espalda baja.'
    ],
    'smith-machine-sumo-romanian-deadlift',
    NULL
  ),
  (
    NULL,
    'Hip Thrust en Máquina',
    'Machine Hip Thrust',
    ARRAY['empuje cadera máquina', 'hip thrust guiado', 'glúteos en máquina'],
    ARRAY['hip thrust machine', 'glute drive machine'],
    'machine',
    'weight_reps',
    'Glúteos',
    ARRAY['Isquiotibiales'],
    'Máquina de hip thrust',
    ARRAY[
      'Ajusta el respaldo y cinturón acolchado sobre el pliegue de la cadera.',
      'Coloca los pies al ancho de hombros buscando tibias verticales en la parte alta.',
      'Empuja por los talones haciendo una pausa de un segundo con glúteos contraídos arriba.'
    ],
    'machine-hip-thrust',
    NULL
  ),
  (
    NULL,
    'Abducción de Cadera en Máquina',
    'Machine Hip Abduction',
    ARRAY['abductores en máquina', 'apertura cadera máquina', 'glúteo medio máquina'],
    ARRAY['hip abduction machine', 'seated abductor machine'],
    'machine',
    'weight_reps',
    'Glúteos',
    '{}'::text[],
    'Máquina de abducción de cadera',
    ARRAY[
      'Apoya la espalda o inclínate ligeramente adelante según comodidad para enfatizar glúteo medio.',
      'Separa los muslos abriendo contra los rodillos con movimiento suave y constante.',
      'Regresa despacio resistiendo la carga sin dejar que las placas choquen entre sí.'
    ],
    'machine-hip-abduction',
    NULL
  ),
  (
    NULL,
    'Aducción de Cadera en Máquina',
    'Machine Hip Adduction',
    ARRAY['aductores en máquina', 'cierre piernas máquina', 'cara interna muslo'],
    ARRAY['hip adduction machine', 'seated adductor machine'],
    'machine',
    'weight_reps',
    'Cuádriceps',
    ARRAY['Glúteos'],
    'Máquina de aducción de cadera',
    ARRAY[
      'Ajusta la apertura inicial a un rango cómodo que estire suavemente la parte interna del muslo.',
      'Cierra las piernas de forma controlada manteniendo la pelvis fija en el asiento.',
      'Pausa un instante al juntar los rodillos antes de volver con control.'
    ],
    'machine-hip-adduction',
    NULL
  ),
  (
    NULL,
    'Patada de Glúteo en Máquina',
    'Glute Kickback Machine',
    ARRAY['kickback glúteo máquina', 'extensión cadera máquina', 'patada trasera máquina'],
    ARRAY['machine glute kickback', 'kneeling kickback machine'],
    'machine',
    'weight_reps',
    'Glúteos',
    ARRAY['Isquiotibiales'],
    'Máquina de patada de glúteo',
    ARRAY[
      'Apoya el torso y la rodilla contraria de manera firme para estabilizar la pelvis.',
      'Empuja la plataforma hacia atrás y ligeramente arriba apretando el glúteo al final.',
      'Evita arquear la zona lumbar durante la extensión y controla el regreso.'
    ],
    'glute-kickback-machine',
    NULL
  ),
  (
    NULL,
    'Elevación de Talones de Pie en Máquina',
    'Standing Calf Raise (Machine)',
    ARRAY['gemelos de pie máquina', 'pantorrilla de pie máquina', 'calf raise máquina'],
    ARRAY['machine standing calf raise', 'standing calf machine'],
    'machine',
    'weight_reps',
    'Gemelos',
    '{}'::text[],
    'Máquina de gemelos de pie',
    ARRAY[
      'Sitúa la bola del pie en el borde de la plataforma manteniendo las rodillas casi rectas.',
      'Baja lentamente los talones buscando estiramiento completo con una pausa breve abajo.',
      'Empuja alto hasta quedar de puntillas y sostén la contracción arriba sin rebotar.'
    ],
    'standing-calf-raise-machine',
    NULL
  ),
  (
    NULL,
    'Pull Through en Polea',
    'Cable Pull Through',
    ARRAY['pull through', 'bisagra de cadera en polea', 'glúteos cuerda polea'],
    ARRAY['cable rope pull through', 'hip hinge cable'],
    'cable',
    'weight_reps',
    'Glúteos',
    ARRAY['Isquiotibiales', 'Lumbar'],
    'Polea baja con cuerda',
    ARRAY[
      'Colócate de espaldas a la polea baja sujetando la cuerda entre las piernas.',
      'Lleva la cadera hacia atrás dejando que la polea guíe el estiramiento de glúteos e isquios.',
      'Extiende la cadera con firmeza apretando los glúteos sin encoger los hombros ni hiperextender.'
    ],
    'cable-pull-through',
    NULL
  ),
  (
    NULL,
    'Patada de Glúteo en Polea',
    'Cable Kickback',
    ARRAY['kickback glúteo polea', 'patada trasera con tobillera', 'glúteo en cable'],
    ARRAY['cable glute kickback', 'standing cable kickback'],
    'cable',
    'weight_reps',
    'Glúteos',
    ARRAY['Isquiotibiales'],
    'Polea baja y tobillera',
    ARRAY[
      'Sujeta la estructura de la polea para estabilizar el tronco y mantener ligera inclinación.',
      'Extiende la pierna hacia atrás guiando desde el glúteo con mínima flexión lumbar.',
      'Regresa despacio manteniendo tensión continua antes de cambiar de lado.'
    ],
    'cable-kickback',
    NULL
  ),

  -- ============================================================================
  -- GRUPO 6: Calistenia, Peso Corporal y Glúteos en Suelo (85–102)
  -- ============================================================================
  (
    NULL,
    'Flexiones Inclinadas',
    'Incline Push Up',
    ARRAY['lagartijas inclinadas', 'flexiones manos elevadas', 'push ups inclinadas'],
    ARRAY['incline push ups', 'hands elevated push up'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Pecho',
    ARRAY['Tríceps', 'Hombros'],
    'Banco o cajón estable',
    ARRAY[
      'Apoya las manos sobre una superficie elevada manteniendo una línea recta de cabeza a talones.',
      'Baja el pecho hacia el borde del banco con los codos en diagonal a unos 45°.',
      'Empuja hasta extender los brazos sin hundir la cadera ni relajar el abdomen.'
    ],
    'incline-push-up',
    NULL
  ),
  (
    NULL,
    'Flexiones Declinadas',
    'Decline Push Up',
    ARRAY['lagartijas declinadas', 'flexiones pies elevados', 'push ups declinadas'],
    ARRAY['decline push ups', 'feet elevated push up'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Pecho',
    ARRAY['Hombros', 'Tríceps'],
    'Banco o cajón estable',
    ARRAY[
      'Eleva los pies sobre el banco y ubica las manos ligeramente más anchas que los hombros.',
      'Mantén el core apretado para evitar curvar la espalda baja durante el descenso.',
      'Baja controlando hasta rozar el suelo y empuja activando el pecho superior.'
    ],
    'decline-push-up',
    NULL
  ),
  (
    NULL,
    'Flexiones Agarre Cerrado (Diamante)',
    'Close-Grip Push-Up',
    ARRAY['flexiones diamante', 'lagartijas cerradas', 'flexiones para tríceps'],
    ARRAY['diamond push up', 'close grip push ups'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Tríceps',
    ARRAY['Pecho', 'Hombros'],
    'Ninguno (suelo)',
    ARRAY[
      'Coloca las manos cerca bajo el esternón y mantén los codos pegados al cuerpo al bajar.',
      'Conserva glúteos y abdomen firmes evitando que la cadera caiga.',
      'Empuja concentrando la fuerza en los tríceps hasta bloquear arriba.'
    ],
    'close-grip-push-up',
    NULL
  ),
  (
    NULL,
    'Flexiones Anchas',
    'Push-Up Wide',
    ARRAY['lagartijas abiertas', 'flexiones agarre ancho', 'wide push up'],
    ARRAY['wide grip push up', 'wide push ups'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Pecho',
    ARRAY['Hombros', 'Tríceps'],
    'Ninguno (suelo)',
    ARRAY[
      'Separa las manos más allá del ancho de los hombros manteniendo muñecas cómodas.',
      'Desciende buscando buen estiramiento pectoral con cuello alineado.',
      'Empuja contrayendo el pecho hacia el centro sin perder rigidez del tronco.'
    ],
    'push-up-wide',
    NULL
  ),
  (
    NULL,
    'Flexiones Arquero',
    'Archer Push-Up',
    ARRAY['archer push up', 'lagartijas arquero', 'flexiones unilaterales asistidas'],
    ARRAY['archer push ups', 'side to side push up'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Pecho',
    ARRAY['Tríceps', 'Hombros', 'Core'],
    'Ninguno (suelo)',
    ARRAY[
      'Adopta un apoyo amplio y traslada la mayor parte del peso hacia un brazo que flexiona.',
      'Mantén el otro brazo casi extendido actuando como soporte lateral.',
      'Empuja fuerte con el brazo activo hasta volver al centro y alterna de lado.'
    ],
    'archer-push-up',
    NULL
  ),
  (
    NULL,
    'Flexiones en Pica (Pike Push-Up)',
    'Pike Push-Up',
    ARRAY['pike push up', 'flexiones en v invertida', 'flexiones de hombro'],
    ARRAY['pike push ups', 'shoulder push up'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Hombros',
    ARRAY['Tríceps', 'Pecho'],
    'Ninguno (suelo)',
    ARRAY[
      'Eleva la cadera formando una V invertida con manos firmes al ancho de hombros.',
      'Inclina la cabeza hacia adelante frente a las manos formando un trípode al descender.',
      'Empuja alejando el suelo hasta alinear la cabeza entre los brazos.'
    ],
    'pike-push-up',
    NULL
  ),
  (
    NULL,
    'Fondos en Banco',
    'Bench Dips',
    ARRAY['dips en banco', 'fondos de tríceps en banco', 'fondos caseros'],
    ARRAY['tricep bench dips', 'chair dips'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Tríceps',
    ARRAY['Pecho', 'Hombros'],
    'Banco o cajón estable',
    ARRAY[
      'Apoya las palmas en el borde del banco manteniendo los hombros lejos de las orejas.',
      'Baja deslizando la espalda cerca del banco sin forzar la extensión del hombro.',
      'Empuja con los tríceps hasta extender los codos arriba.'
    ],
    'bench-dips',
    NULL
  ),
  (
    NULL,
    'Dominada Escapular',
    'Scapular Pull-up',
    ARRAY['retracción escapular colgado', 'scapular pull up', 'activación dorsal barra'],
    ARRAY['scapular pull ups', 'hanging scapular depression'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Espalda',
    ARRAY['Trapecio', 'Antebrazos'],
    'Barra fija de dominadas',
    ARRAY[
      'Cuélgate con brazos completamente rectos y abdomen ligeramente activo.',
      'Sin flexionar los codos, deprime y retrae las escápulas elevando ligeramente el pecho.',
      'Sostén arriba un segundo y vuelve a relajar con control hasta la posición de colgado.'
    ],
    'scapular-pull-up',
    NULL
  ),
  (
    NULL,
    'Sentadilla con Peso Corporal',
    'Bodyweight Squat',
    ARRAY['sentadilla libre', 'sentadilla al aire', 'air squat'],
    ARRAY['air squat', 'unweighted squat'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Cuádriceps',
    ARRAY['Glúteos'],
    'Ninguno',
    ARRAY[
      'Sitúa los pies al ancho de hombros con las puntas ligeramente hacia afuera.',
      'Baja llevando cadera y rodillas en conjunto manteniendo toda la planta apoyada.',
      'Sube empujando el suelo hasta extender caderas y rodillas completamente.'
    ],
    'bodyweight-squat',
    NULL
  ),
  (
    NULL,
    'Sentadilla Búlgara con Peso Corporal',
    'Bulgarian Split Squat',
    ARRAY['búlgara sin peso', 'sentadilla búlgara libre', 'rear foot elevated split squat'],
    ARRAY['bodyweight bulgarian split squat', 'rfess bodyweight'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Cuádriceps',
    ARRAY['Glúteos'],
    'Banco o cajón para el pie trasero',
    ARRAY[
      'Apoya el empeine del pie trasero sobre el banco manteniendo las caderas niveladas.',
      'Baja controlando la estabilidad de la rodilla delantera con el torso firme.',
      'Empuja fuerte con la pierna frontal y completa las repeticiones antes de cambiar.'
    ],
    'bulgarian-split-squat',
    NULL
  ),
  (
    NULL,
    'Zancadas Caminando',
    'Walking Lunge',
    ARRAY['estocadas caminando', 'zancada en movimiento', 'walking lunges'],
    ARRAY['bodyweight walking lunge', 'walking lunges'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Cuádriceps',
    ARRAY['Glúteos', 'Isquiotibiales'],
    'Ninguno (espacio para avanzar)',
    ARRAY[
      'Avanza un paso controlado apoyando primero el talón y flexionando ambas rodillas.',
      'Mantén el pecho erguido y el core activo para evitar balanceos laterales.',
      'Impúlsate con la pierna delantera para enlazar el siguiente paso con fluidez.'
    ],
    'walking-lunge',
    NULL
  ),
  (
    NULL,
    'Zancada Inversa con Peso Corporal',
    'Bodyweight Reverse Lunge',
    ARRAY['zancada atrás libre', 'estocada inversa sin peso', 'reverse lunge'],
    ARRAY['reverse lunge bodyweight', 'backward lunge'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Cuádriceps',
    ARRAY['Glúteos'],
    'Ninguno',
    ARRAY[
      'Da un paso largo hacia atrás bajando la rodilla posterior muy cerca del suelo.',
      'Conserva el peso principalmente sobre el talón y medio pie de la pierna frontal.',
      'Vuelve arriba empujando con la pierna delantera de forma estable.'
    ],
    'bodyweight-reverse-lunge',
    NULL
  ),
  (
    NULL,
    'Zancada Lateral Alterna',
    'Bodyweight Alternating Lateral Lunge',
    ARRAY['zancada lateral', 'estocada de lado', 'side lunge'],
    ARRAY['lateral lunge', 'alternating side lunge'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Cuádriceps',
    ARRAY['Glúteos'],
    'Ninguno',
    ARRAY[
      'Da un paso amplio hacia un lado manteniendo ambos pies planos y mirando al frente.',
      'Flexiona la pierna del lado que recibe el peso llevando la cadera atrás mientras la otra queda recta.',
      'Empuja fuerte para regresar al centro y alterna hacia el lado contrario.'
    ],
    'bodyweight-alternating-lateral-lunge',
    NULL
  ),
  (
    NULL,
    'Bajada Unilateral desde Cajón (Step-Down)',
    'Single-Leg Step-Down',
    ARRAY['step down unilateral', 'bajada a una pierna', 'control rodilla cajón'],
    ARRAY['step down exercise', 'single leg box step down'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Cuádriceps',
    ARRAY['Glúteos'],
    'Cajón o escalón bajo',
    ARRAY[
      'Párate sobre un pie en el borde del escalón manteniendo la pelvis horizontal.',
      'Baja lentamente flexionando la pierna de apoyo hasta rozar el suelo con el talón libre.',
      'Sube sin impulsarte desde abajo cuidando la alineación de la rodilla.'
    ],
    'single-leg-step-down',
    NULL
  ),
  (
    NULL,
    'Curl Nórdico de Isquiotibiales',
    'Nordic Hamstring Curl',
    ARRAY['nordic curl', 'curl nórdico', 'excéntrico isquiotibiales'],
    ARRAY['nordic curl', 'nordic hamstring'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Isquiotibiales',
    ARRAY['Glúteos', 'Core'],
    'Anclaje de tobillos o compañero',
    ARRAY[
      'Asegura los tobillos y mantén una línea recta desde las rodillas hasta los hombros.',
      'Desciende hacia el suelo lo más lento posible frenando con los isquiotibiales.',
      'Apoya las manos suavemente al final y empújate lo justo para ayudar en la subida.'
    ],
    'nordic-hamstring-curl',
    NULL
  ),
  (
    NULL,
    'Puente de Glúteos',
    'Glute Bridge',
    ARRAY['puente glúteo', 'elevación de cadera en suelo', 'glute bridge'],
    ARRAY['floor glute bridge', 'bodyweight glute bridge'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Glúteos',
    ARRAY['Isquiotibiales', 'Core'],
    'Colchoneta (opcional)',
    ARRAY[
      'Acuéstate boca arriba con rodillas flexionadas y talones cerca de los glúteos.',
      'Empuja a través de los talones elevando la cadera hasta alinear rodillas, cadera y hombros.',
      'Aprieta fuerte los glúteos arriba sin arquear en exceso la zona lumbar.'
    ],
    'glute-bridge',
    NULL
  ),
  (
    NULL,
    'Puente de Glúteos Unilateral',
    'Single Leg Glute Bridge',
    ARRAY['puente glúteo una pierna', 'elevación cadera unilateral', 'single leg bridge'],
    ARRAY['one leg glute bridge', 'unilateral glute bridge'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Glúteos',
    ARRAY['Isquiotibiales', 'Core'],
    'Colchoneta (opcional)',
    ARRAY[
      'Mantén una pierna extendida o flexionada en el aire sin moverla durante la repetición.',
      'Empuja con el talón de la pierna apoyada evitando que la pelvis gire o caiga.',
      'Pausa arriba sintiendo la contracción máxima del glúteo y desciende con control.'
    ],
    'single-leg-glute-bridge',
    NULL
  ),
  (
    NULL,
    'Frog Pump para Glúteos',
    'Frog Pump',
    ARRAY['frog pump', 'puente rana glúteos', 'activación glúteo suelo'],
    ARRAY['frog pumps', 'butterfly glute bridge'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Glúteos',
    '{}'::text[],
    'Colchoneta (opcional)',
    ARRAY[
      'Junta las plantas de los pies dejando las rodillas caer hacia los lados.',
      'Mantén el mentón levemente hacia el pecho y realiza empujes cortos y controlados.',
      'Sostén la contracción arriba en cada repetición evitando arquear la espalda baja.'
    ],
    'frog-pump',
    NULL
  ),

  -- ============================================================================
  -- GRUPO 7: Core, Estabilidad y Control Lumbo-Pélvico (103–120)
  -- ============================================================================
  (
    NULL,
    'Sentadilla Isométrica en Pared (Wall Sit)',
    'Wall Sit',
    ARRAY['wall sit', 'sentadilla en pared', 'isométrico cuádriceps'],
    ARRAY['wall squat hold', 'isometric wall sit'],
    'isometric_time',
    'duration_only',
    'Cuádriceps',
    ARRAY['Glúteos'],
    'Pared',
    ARRAY[
      'Apoya toda la espalda y la cabeza contra la pared bajando hasta formar un ángulo cercano a 90° en rodillas.',
      'Mantén los talones firmes bajo las rodillas evitando apoyar las manos en los muslos.',
      'Respira de manera constante sosteniendo la tensión durante el tiempo objetivo.'
    ],
    'wall-sit',
    NULL
  ),
  (
    NULL,
    'Plancha Alta con Manos',
    'Hand Plank',
    ARRAY['plancha alta', 'high plank', 'plancha brazos estirados'],
    ARRAY['high plank', 'straight arm plank'],
    'isometric_time',
    'duration_only',
    'Core',
    ARRAY['Hombros', 'Glúteos'],
    'Colchoneta (opcional)',
    ARRAY[
      'Coloca las muñecas justo debajo de los hombros y empuja el suelo separando ligeramente las escápulas.',
      'Aprieta abdomen y glúteos para dibujar una línea recta de cabeza a talones.',
      'Evita dejar caer la cadera o elevar demasiado los glúteos.'
    ],
    'hand-plank',
    NULL
  ),
  (
    NULL,
    'Dead Bug (Bicho Muerto)',
    'Dead Bug',
    ARRAY['dead bug', 'bicho muerto', 'anti-extensión core'],
    ARRAY['deadbug exercise', 'supine dead bug'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Core',
    '{}'::text[],
    'Colchoneta',
    ARRAY[
      'Tumbado boca arriba, mantén la zona lumbar pegada al suelo durante todo el ejercicio.',
      'Extiende simultáneamente brazo y pierna contrarios de manera lenta y controlada.',
      'Exhala al alargar las extremidades y regresa a la posición de mesa sin arquear la espalda.'
    ],
    'dead-bug',
    NULL
  ),
  (
    NULL,
    'Dead Bug con Mancuernas',
    'Dead Bug (Weighted)',
    ARRAY['bicho muerto con peso', 'dead bug con mancuernas', 'dead bug lastrado'],
    ARRAY['weighted dead bug', 'dumbbell dead bug'],
    'dumbbell',
    'weight_reps',
    'Core',
    ARRAY['Hombros'],
    'Mancuernas ligeras y colchoneta',
    ARRAY[
      'Sostén dos mancuernas ligeras sobre los hombros manteniendo costillas abajo y lumbar firme.',
      'Extiende brazo y pierna opuestos despacio evitando que la espalda baja se despegue.',
      'Retorna con control antes de alternar hacia el lado contrario.'
    ],
    'dead-bug-weighted',
    NULL
  ),
  (
    NULL,
    'Bird Dog (Perro de Caza)',
    'Bird Dog',
    ARRAY['bird dog', 'perro de caza', 'estabilidad lumbar cuadrupedia'],
    ARRAY['birddog', 'quadruped opposite arm leg raise'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Core',
    ARRAY['Lumbar', 'Glúteos'],
    'Colchoneta',
    ARRAY[
      'Desde cuadrupedia, alinea manos bajo hombros y rodillas bajo caderas con columna neutra.',
      'Extiende un brazo al frente y la pierna contraria hacia atrás sin rotar la pelvis.',
      'Sostén 1 a 2 segundos en línea recta y regresa con suavidad.'
    ],
    'bird-dog',
    NULL
  ),
  (
    NULL,
    'Press Pallof Anti-Rotación',
    'Pallof Press',
    ARRAY['pallof press', 'press anti-rotación', 'core en polea'],
    ARRAY['cable pallof press', 'anti rotation press'],
    'cable',
    'weight_reps',
    'Core',
    ARRAY['Hombros'],
    'Polea media o banda elástica',
    ARRAY[
      'Colócate de lado al anclaje con pies firmes y rodillas ligeramente flexionadas.',
      'Empuja las manos al frente desde el esternón resistiendo la fuerza lateral que intenta girarte.',
      'Pausa con brazos estirados manteniendo hombros y caderas cuadrados.'
    ],
    'pallof-press',
    NULL
  ),
  (
    NULL,
    'Crunch Abdominal Inverso',
    'Reverse Crunch',
    ARRAY['crunch inverso', 'abdomen inferior', 'elevación de pelvis'],
    ARRAY['reverse crunches', 'floor reverse crunch'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Core',
    '{}'::text[],
    'Colchoneta',
    ARRAY[
      'Acuéstate boca arriba con rodillas flexionadas y brazos firmes a los costados.',
      'Despega suavemente el sacro del suelo enrollando la pelvis hacia el pecho.',
      'Desciende lento evitando balancear las piernas para generar inercia.'
    ],
    'reverse-crunch',
    NULL
  ),
  (
    NULL,
    'Escaladores (Mountain Climber)',
    'Mountain Climber',
    ARRAY['mountain climbers', 'escalador', 'alpinista core'],
    ARRAY['mountain climbers', 'running plank'],
    'calisthenics_bodyweight',
    'duration_only',
    'Core',
    ARRAY['Hombros', 'Cardio'],
    'Colchoneta (opcional)',
    ARRAY[
      'Parte de plancha alta manteniendo muñecas bajo hombros y espalda estable.',
      'Lleva cada rodilla hacia el pecho alternando con ritmo fluido sin elevar demasiado la cadera.',
      'Mantén el abdomen firme durante todo el intervalo cronometrado.'
    ],
    'mountain-climber',
    NULL
  ),
  (
    NULL,
    'Paseo de Maleta con Mancuerna',
    'Dumbbell Suitcase Carry',
    ARRAY['suitcase carry', 'paseo de granjero unilateral', 'caminata maleta'],
    ARRAY['single arm farmers carry', 'suitcase walk'],
    'dumbbell',
    'weight_reps',
    'Core',
    ARRAY['Antebrazos', 'Trapecio'],
    'Mancuerna pesada',
    ARRAY[
      'Carga una sola mancuerna al costado y camina manteniendo ambos hombros completamente nivelados.',
      'Activa los oblicuos del lado contrario para resistir la inclinación lateral.',
      'Da pasos cortos y firmes mirando al frente con postura erguida.'
    ],
    'dumbbell-suitcase-carry',
    NULL
  ),
  (
    NULL,
    'Crunch Bicicleta',
    'Bicycle Crunches',
    ARRAY['abdominales bicicleta', 'bicycle crunch', 'oblicuos bicicleta'],
    ARRAY['bicycle crunch', 'air bike abs'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Core',
    '{}'::text[],
    'Colchoneta',
    ARRAY[
      'Evita tirar del cuello con las manos; dirige el movimiento desde la rotación del torso.',
      'Acerca el hombro hacia la rodilla contraria mientras extiendes la otra pierna con control.',
      'Mantén la zona lumbar estable y un ritmo pausado para maximizar tensión abdominal.'
    ],
    'bicycle-crunches',
    NULL
  ),
  (
    NULL,
    'Crunch Abdominal en Suelo',
    'Crunches',
    ARRAY['crunch abdominal', 'encogimientos abdominales', 'abdominal clásico'],
    ARRAY['abdominal crunch', 'floor crunch'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Core',
    '{}'::text[],
    'Colchoneta',
    ARRAY[
      'Flexiona suavemente la columna acercando las costillas hacia la pelvis.',
      'Despega solo los omóplatos del suelo manteniendo la zona lumbar apoyada.',
      'Exhala arriba, sostén un instante y baja despacio sin dejar caer la cabeza.'
    ],
    'crunches',
    NULL
  ),
  (
    NULL,
    'Abdominales en V (V-Up)',
    'V-Up',
    ARRAY['v-ups', 'abdominales en v', 'navaja abdominal'],
    ARRAY['v ups', 'jackknife crunch'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Core',
    '{}'::text[],
    'Colchoneta',
    ARRAY[
      'Parte extendido boca arriba manteniendo el abdomen contraído antes de iniciar.',
      'Eleva simultáneamente torso y piernas formando una V para acercar manos y pies.',
      'Regresa con control evitando golpear la espalda baja o los talones en el suelo.'
    ],
    'v-up',
    NULL
  ),
  (
    NULL,
    'Giro Ruso con Peso Corporal',
    'Bodyweight Russian Twist',
    ARRAY['russian twist libre', 'giros rusos sin peso', 'torsión oblicuos'],
    ARRAY['russian twist', 'seated oblique twist'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Core',
    '{}'::text[],
    'Colchoneta (opcional)',
    ARRAY[
      'Inclina el torso hacia atrás manteniendo la columna recta y el pecho abierto.',
      'Gira los hombros lado a lado controlando la rotación desde los oblicuos.',
      'Mantén los talones apoyados o elevados según tu nivel de control.'
    ],
    'bodyweight-russian-twist',
    NULL
  ),
  (
    NULL,
    'Giro Ruso con Mancuerna',
    'Dumbbell Russian Twist',
    ARRAY['russian twist con mancuerna', 'giros rusos con peso', 'oblicuos mancuerna'],
    ARRAY['weighted russian twist', 'db russian twist'],
    'dumbbell',
    'weight_reps',
    'Core',
    '{}'::text[],
    'Mancuerna y colchoneta',
    ARRAY[
      'Sujeta la mancuerna frente al pecho y gira todo el torso, no solo los brazos.',
      'Evita redondear la zona lumbar manteniendo el abdomen tenso en cada repetición.',
      'Alterna ambos lados con movimiento fluido y sin rebotes contra el suelo.'
    ],
    'dumbbell-russian-twist',
    NULL
  ),
  (
    NULL,
    'Elevación de Rodillas en Silla Romana',
    'Captain''s Chair Knee Raise',
    ARRAY['rodillas al pecho silla romana', 'captains chair', 'elevación rodillas paralelas'],
    ARRAY['captains chair knee raise', 'vertical knee raise'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Core',
    '{}'::text[],
    'Silla romana / soporte de antebrazos',
    ARRAY[
      'Apoya firme espalda y antebrazos empujando los hombros hacia abajo.',
      'Sube las rodillas enrollando la pelvis hacia el abdomen en lugar de solo doblar la cadera.',
      'Desciende lento evitando balancear el cuerpo.'
    ],
    'captains-chair-knee-raise',
    NULL
  ),
  (
    NULL,
    'Crunch Abdominal en Máquina',
    'Machine Crunch',
    ARRAY['ab crunch máquina', 'abdominales en máquina', 'crunch sentado guiado'],
    ARRAY['ab crunch machine', 'seated abdominal crunch'],
    'machine',
    'weight_reps',
    'Core',
    '{}'::text[],
    'Máquina de crunch abdominal',
    ARRAY[
      'Ajusta el asiento alineando el eje de giro con la cintura.',
      'Flexiona el tronco usando el abdomen en lugar de tirar únicamente con los brazos.',
      'Exhala al contraer arriba y controla la vuelta sin dejar caer el peso.'
    ],
    'machine-crunch',
    NULL
  ),
  (
    NULL,
    'Elevación de Piernas Rectas Tumbado',
    'Lying Leg Raise, straight legs',
    ARRAY['elevación piernas suelo', 'piernas rectas tumbado', 'lying leg raise'],
    ARRAY['lying straight leg raise', 'floor leg raises'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Core',
    '{}'::text[],
    'Colchoneta',
    ARRAY[
      'Mantén las piernas juntas y rectas presionando suavemente la lumbar contra la colchoneta.',
      'Eleva las piernas hacia la vertical con control y sin despegar la cabeza con tensión.',
      'Baja lentamente deteniéndote justo antes de que se arquee la zona baja de la espalda.'
    ],
    'lying-leg-raise-straight-legs',
    NULL
  ),
  (
    NULL,
    'Pies a la Barra (Toes-to-Bar)',
    'Toes-to-Bar',
    ARRAY['toes to bar', 't2b', 'pies a barra dominadas'],
    ARRAY['toes to bar', 'strict toes to bar'],
    'calisthenics_bodyweight',
    'bodyweight_reps',
    'Core',
    ARRAY['Espalda', 'Antebrazos'],
    'Barra fija de dominadas',
    ARRAY[
      'Parte de un colgado firme activando dorsales y apretando fuerte la barra.',
      'Eleva las piernas y enrolla la pelvis para acercar los pies hacia la barra con control.',
      'Desciende frenando el balanceo antes de iniciar la siguiente repetición.'
    ],
    'toes-to-bar',
    NULL
  )
ON CONFLICT (name_es) WHERE user_id IS NULL DO NOTHING;
