export const lessons = [
  {
    goal: "Isolar uma incógnita sem alterar a igualdade.",
    intro:
      "Imagine uma balança em equilíbrio. Retirar a mesma massa dos dois pratos mantém o equilíbrio. Na equação, cada prato representa um membro. Queremos descobrir qual número torna os dois membros iguais.",
    rule: "Some ou subtraia a mesma quantidade dos dois lados. Para desfazer uma multiplicação, divida ambos pelo mesmo número diferente de zero.",
    formula: "ax+b=c \\quad \\Rightarrow \\quad x=\\frac{c-b}{a},\\quad a\\ne0",
    examples: [
      "x + 7 = 12. Subtraia 7 dos dois lados. Sobra x = 5. Confira que 5 + 7 = 12.",
      "3x = 18. Divida ambos por 3 e obtenha x = 6. Três grupos de seis somam dezoito.",
    ],
    cards: [
      ["Como desfazer +7?", "Subtraia 7 dos dois membros."],
      [
        "Por que não dividir por zero?",
        "A divisão por zero não tem resultado definido.",
      ],
    ],
  },
  {
    goal: "Aplicar a distributiva e reconhecer expressões equivalentes.",
    intro:
      "Dois pacotes com x lápis e três canetas cada contêm 2x lápis e seis canetas. O fator de fora multiplica cada parcela dentro dos parênteses.",
    rule: "Distribua, agrupe termos semelhantes e então use as operações inversas. Expressões equivalentes têm o mesmo valor para cada x permitido.",
    formula: "a(x+b)=ax+ab",
    examples: [
      "2(x + 3) = 14. Distribua para obter 2x + 6 = 14. Subtraia 6 e divida por 2. Logo x = 4.",
      "3(x − 2) = x + 8. Temos 3x − 6 = x + 8. Subtraindo x e somando 6, chegamos a 2x = 14 e x = 7.",
    ],
    cards: [
      ["Quanto vale 4(x + 2)?", "4x + 8, pois 4 multiplica as duas parcelas."],
      ["3x + 2x equivale a quê?", "5x. Some os coeficientes."],
    ],
  },
  {
    goal: "Traduzir uma situação em uma equação e interpretar a solução.",
    intro:
      "Ao comparar preços, separe o valor fixo do valor por unidade. Escolha uma letra para representar a quantidade desconhecida e registre sua unidade.",
    rule: "Escreva o custo total como taxa fixa mais preço unitário vezes quantidade. Confira a resposta no enunciado e descarte valores impossíveis no contexto.",
    formula: "C=f+px",
    examples: [
      "Uma corrida custa R$ 6 mais R$ 2 por km. Para R$ 20, temos 6 + 2x = 20. Restam R$ 14 para a distância, ou 7 km.",
      "Um ingresso de R$ 12 e três sucos iguais custam R$ 27. De 12 + 3x = 27 resulta 3x = 15, então cada suco custa R$ 5.",
    ],
    cards: [
      [
        "Como testar uma solução?",
        "Substitua x no problema e confira o total e a unidade.",
      ],
      [
        "Uma quantidade de livros pode ser 2,5?",
        "Não para livros inteiros. Examine as restrições do contexto.",
      ],
    ],
  },
];
export const questions: [string, number, string][] = [
  ["x + 9 = 15", 6, "Subtraia 9 de ambos os lados."],
  ["x − 4 = −7", -3, "Some 4 ao número negativo."],
  ["5x = 35", 7, "Divida por 5."],
  ["x/3 = 4", 12, "Multiplique ambos por 3."],
  ["2(x + 4) = 18", 5, "Divida por 2 antes de subtrair 4."],
  ["3(x − 1) = 12", 5, "Divida por 3 e some 1."],
  [
    "Ana escreveu 3(x + 2) = 3x + 2. Qual constante corrige o erro?",
    6,
    "O 3 também multiplica o 2.",
  ],
  ["4x − 2 = 2x + 6", 4, "Retire 2x de ambos os lados e some 2."],
  [
    "Dois livros iguais e R$ 5 de frete custam R$ 29. Quanto custa cada livro?",
    12,
    "Desconte o frete e divida por dois.",
  ],
  [
    "Quanto vale um número cujo triplo mais 4 dá 31?",
    9,
    "Resolva 3x + 4 = 31.",
  ],
  [
    "Um retângulo tem perímetro 26 cm e largura 5 cm. Qual o comprimento em cm?",
    8,
    "Metade do perímetro é a soma das dimensões.",
  ],
  [
    "Uma conta de R$ 22 inclui R$ 7 fixos e R$ 3 por dia. Quantos dias?",
    5,
    "Retire o valor fixo e divida pela diária.",
  ],
  ["x − 6 = 10", 16, "Some seis."],
  ["5(x + 2) = 25", 3, "Divida por cinco e subtraia dois."],
  [
    "Quatro bilhetes e R$ 3 de taxa custam R$ 35. Qual o valor de cada bilhete?",
    8,
    "Resolva 4x + 3 = 35.",
  ],
];
export function check(input: string, i: number) {
  return (
    /^-?\d+([,.]\d+)?$/.test(input.trim()) &&
    Number(input.replace(",", ".")) === questions[i][1]
  );
}
