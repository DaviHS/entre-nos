export const RELATIONSHIP_START_DEFAULT = '2023-05-20'

export const EXPENSE_CATEGORIES = [
  { name: 'Moradia', color: '#A97C6C' },
  { name: 'Alimentação', color: '#C79B7A' },
  { name: 'Transporte', color: '#8E9B86' },
  { name: 'Lazer', color: '#C48B86' },
  { name: 'Saúde', color: '#9A8AA0' },
  { name: 'Compras', color: '#D0A98F' },
  { name: 'Contas', color: '#7E8B99' },
  { name: 'Casamento', color: '#B77C74' },
  { name: 'Outros', color: '#A69A8E' },
]

export const INCOME_CATEGORIES = [
  { name: 'Salário', color: '#7F9273' },
  { name: 'Freelance', color: '#96A581' },
  { name: 'Rendimentos', color: '#B3A877' },
  { name: 'Presentes', color: '#C8A27F' },
  { name: 'Outros', color: '#A69A8E' },
]

export const GOAL_COLORS = ['#B77C74', '#C9A989', '#8E9B86', '#D9B8AE', '#A98E9C', '#7E8B99']

export const DEFAULT_ALBUMS: { name: string; description: string; category: string }[] = [
  { name: 'Nosso começo', description: 'Onde tudo começou.', category: 'namoro' },
  { name: 'Nossos passeios', description: 'Dias simples que viraram memória.', category: 'passeios' },
  { name: 'Viagens', description: 'Os lugares que conhecemos juntos.', category: 'viagens' },
  { name: 'Momentos especiais', description: 'Datas que merecem ser lembradas.', category: 'especiais' },
  { name: 'Nosso noivado', description: 'O sim que mudou tudo.', category: 'noivado' },
  { name: 'Nossa família', description: 'Quem caminha com a gente.', category: 'familia' },
  { name: 'Nosso casamento', description: 'O grande dia e o que vem depois.', category: 'casamento' },
]

export const WEDDING_TASK_DEFAULTS = [
  { title: 'Definir orçamento', category: 'orçamento' },
  { title: 'Escolher local', category: 'local' },
  { title: 'Lista de convidados', category: 'convidados' },
  { title: 'Convites', category: 'convites' },
  { title: 'Vestido e traje', category: 'trajes' },
  { title: 'Buffet', category: 'buffet' },
  { title: 'Decoração', category: 'decoração' },
  { title: 'Fotografia', category: 'fotografia' },
  { title: 'Filmagem', category: 'filmagem' },
  { title: 'Cerimônia', category: 'cerimônia' },
  { title: 'Lua de mel', category: 'lua de mel' },
]

export const WEDDING_TASK_CATEGORIES = [
  'orçamento',
  'local',
  'convidados',
  'convites',
  'trajes',
  'buffet',
  'decoração',
  'fotografia',
  'filmagem',
  'cerimônia',
  'lua de mel',
  'geral',
]

export const EVENT_CATEGORIES = [
  { value: 'pessoal', label: 'Pessoal', color: '#8E9B86' },
  { value: 'casal', label: 'Casal', color: '#B77C74' },
  { value: 'familia', label: 'Família', color: '#C9A989' },
  { value: 'financeiro', label: 'Financeiro', color: '#7E8B99' },
  { value: 'casamento', label: 'Casamento', color: '#D0A0A6' },
  { value: 'viagens', label: 'Viagens', color: '#A98E9C' },
] as const

export const HOUSE_ROOMS = ['Sala', 'Quarto', 'Cozinha', 'Banheiro', 'Lavanderia', 'Área externa']
export const HOUSE_CATEGORIES = ['Móveis', 'Eletrodomésticos', 'Enxoval', 'Utensílios', 'Compras']
export const HOUSE_STATUS = [
  { value: 'ideia', label: 'Ideia' },
  { value: 'comprar', label: 'A comprar' },
  { value: 'comprado', label: 'Comprado' },
]

export const DREAM_CATEGORIES = [
  { value: 'lugar', label: 'Lugar para conhecer' },
  { value: 'viagem', label: 'Viagem' },
  { value: 'experiencia', label: 'Experiência' },
  { value: 'objeto', label: 'Objeto' },
  { value: 'projeto', label: 'Projeto futuro' },
  { value: 'meta', label: 'Meta pessoal' },
]

export const DREAM_STATUS = [
  { value: 'sonhando', label: 'Sonhando' },
  { value: 'planejando', label: 'Planejando' },
  { value: 'realizado', label: 'Realizado' },
]

export const DREAM_PRIORITIES = [
  { value: 'alta', label: 'Alta' },
  { value: 'media', label: 'Média' },
  { value: 'baixa', label: 'Baixa' },
]

export const VENDOR_CATEGORIES = [
  'Espaço',
  'Buffet',
  'Fotografia',
  'Filmagem',
  'Decoração',
  'Vestido e traje',
  'Convites',
  'Música',
  'Cerimonial',
  'Lua de mel',
  'Outros',
]

export const GUEST_STATUS = [
  { value: 'pendente', label: 'Pendente' },
  { value: 'confirmado', label: 'Confirmado' },
  { value: 'recusado', label: 'Não virá' },
]

export const DOCUMENT_CATEGORIES = [
  'Documentos pessoais',
  'Contratos',
  'Comprovantes',
  'Documentos do casamento',
  'Documentos da casa',
  'Garantias e notas fiscais',
  'Outros',
]

export const SPECIAL_DATE_KINDS = [
  { value: 'namoro', label: 'Namoro' },
  { value: 'noivado', label: 'Noivado' },
  { value: 'casamento', label: 'Casamento' },
  { value: 'aniversario', label: 'Aniversário' },
  { value: 'outro', label: 'Outro' },
]

export const DAILY_QUESTIONS = [
  'Qual foi a primeira coisa que você notou em mim?',
  'Qual é a nossa memória favorita até hoje?',
  'O que você mais admira em mim?',
  'Qual viagem você sonha em fazer comigo?',
  'O que faz você se sentir em casa?',
  'Qual foi o dia em que você teve certeza?',
  'Qual pequeno gesto meu você mais gosta?',
  'O que você quer que a gente aprenda juntos este ano?',
  'Qual seria o nosso domingo perfeito?',
  'O que você diria para nós dois daqui a dez anos?',
  'Qual música te faz lembrar de nós?',
  'Qual é o seu jeito favorito de receber carinho?',
  'O que te faz rir mesmo nos dias difíceis?',
  'Qual sonho seu você quer que a gente realize primeiro?',
  'Como você imagina nossa casa dos sonhos?',
  'Qual foi a melhor surpresa que já te fiz?',
  'O que você aprendeu comigo sobre amor?',
  'Qual detalhe do nosso cotidiano você não trocaria por nada?',
  'O que você quer celebrar comigo este mês?',
  'Qual foi a nossa melhor conversa?',
  'Se pudéssemos reviver um dia, qual seria?',
  'O que te dá mais orgulho na nossa história?',
  'Qual comida te lembra de um momento nosso?',
  'O que você quer fazer mais vezes juntos?',
  'Qual é o seu lugar favorito no mundo comigo do lado?',
  'O que você agradece por ter vivido comigo?',
  'Como você sabe que eu te amo mesmo sem palavras?',
  'Qual plano simples você quer tirar do papel comigo?',
  'O que você quer que a gente nunca perca?',
  'Qual é a sua lembrança favorita de quando nos conhecemos?',
]

export const CHALLENGE_IDEAS = [
  { title: 'Jantar à luz de velas em casa', description: 'Cozinhem juntos, apaguem as luzes e usem a louça bonita.' },
  { title: 'Noite sem telas', description: 'Uma noite inteira sem celular depois das 20h, só vocês dois.' },
  { title: 'Caminhada no fim de tarde', description: 'Escolham um lugar que ainda não visitaram juntos.' },
  { title: 'Carta um para o outro', description: 'Escrevam uma carta à mão e troquem no domingo.' },
  { title: 'Revejam fotos antigas', description: 'Sentem juntos e passem por um álbum antigo.' },
  { title: 'Cozinhem uma receita nova', description: 'Escolham uma receita que nunca fizeram e dividam as tarefas.' },
  { title: 'Piquenique no parque', description: 'Levem uma canga, frutas e boa conversa.' },
  { title: 'Um agrado inesperado', description: 'Cada um prepara uma pequena surpresa para o outro.' },
  { title: 'Planejem a próxima viagem', description: 'Escolham destino, época e façam um rascunho de orçamento.' },
  { title: 'Momento gratidão', description: 'Cada um fala três coisas que agradece no outro.' },
]

export const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
export const WEEKDAYS_LONG = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
]
export const MONTHS_LONG = [
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]
export const MONTH_NAMES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

export const ROMANTIC_QUOTES = [
  '“O amor não se conta em dias, mas em momentos que o coração guarda.”',
  '“Tudo o que a gente planta com carinho, floresce no tempo certo.”',
  '“Um dia de cada vez, do mesmo lado.”',
  '“Nossa história é feita de escolhas pequenas e diárias.”',
  '“Construir juntos é o nosso jeito favorito de amar.”',
]
