type Drill = [string, number, string, string];
type Generator = (a: number, b: number, c: number) => Drill;
const generators: Record<string, Generator> = {
  "1-1": (a, b, c) => [
    `A tem ${a + c} elementos, B tem ${b + c} e há ${c} em comum. Quantos na união?`,
    a + b + c,
    "Observe a interseção.",
    `A soma ${a + b + 2 * c} conta ${c} elementos duas vezes. Retire uma cópia.`,
  ],
  "1-2": (a, b) => [
    `Qual o maior inteiro x tal que ${a}x < ${a * b}?`,
    b - 1,
    "A igualdade não entra.",
    `Divida por ${a} positivo. O maior inteiro abaixo de ${b} é seu antecessor.`,
  ],
  "1-3": (a, b) => [
    `Qual o menor real permitido em √(${a}x − ${a * b})?`,
    b,
    "O radicando pode ser zero.",
    `Isole x em ${a}x ≥ ${a * b}. Divida pela constante positiva.`,
  ],
  "1-4": (a, b, c) => [
    `Se f(x) = ${a}x e g(x) = x + ${b}, calcule f(g(${c})).`,
    a * (b + c),
    "Comece pela função interna.",
    `A soma interna dá ${b + c}. Multiplique por ${a}.`,
  ],
  "1-5": (a, b) => [
    `Qual o máximo real de −x² + ${2 * a}x + ${b}?`,
    a * a + b,
    "Complete o quadrado.",
    `Escreva −(x − ${a})² + ${a * a + b}. A parcela negativa zera em x = ${a}.`,
  ],
  "1-6": (a, b) => [
    `Após quantas duplicações ${a} chega a ${a * 2 ** b}?`,
    b,
    "Divida pelo valor inicial.",
    `O fator ${2 ** b} deve ser escrito como potência de dois. O expoente é ${b}.`,
  ],
  "1-7": (a, b) => [
    `Qual o logaritmo de ${a ** b} na base ${a}?`,
    b,
    "Use a definição exponencial.",
    `Multiplicar ${b} fatores iguais a ${a} produz ${a ** b}.`,
  ],
  "1-8": (a, b, c) => [
    `Qual o termo de posição ${c} na PA de primeiro termo ${a} e razão ${b}?`,
    a + b * (c - 1),
    "Conte os intervalos.",
    `Ao primeiro valor acrescente ${c - 1} saltos de ${b}.`,
  ],
  "1-9": (a, b) => [
    `Um desenho de área ${a} cm² é ampliado com fator linear ${b}. Qual a nova área em cm²?`,
    a * b * b,
    "A ampliação atua em duas dimensões.",
    `Multiplique a área inicial pelo quadrado do fator, ${b * b}.`,
  ],
  "2-1": (a) => [
    `Quantos graus equivalem a ${a}π/6 radianos?`,
    a * 30,
    "Meia-volta vale π radianos.",
    `Cada sexto de π mede 30°. Multiplique por ${a}.`,
  ],
  "2-2": (a, b) => [
    `Qual o maior valor de ${a} + ${b} cos(t) nos reais?`,
    a + b,
    "Examine o cosseno em zero.",
    `O cosseno atinge 1. Como o coeficiente é positivo, some ${b} ao deslocamento ${a}.`,
  ],
  "2-3": (a) => [
    `Num triângulo o lado oposto a 30° mede ${a}. Quanto mede o oposto a 90°?`,
    a * 2,
    "Compare os senos.",
    `O seno de 90° é o dobro do seno de 30°. Dobre o lado.`,
  ],
  "2-4": (a, b, c) => [
    `Calcule o determinante das linhas (${a},1) e (${b},${c}).`,
    a * c - b,
    "Subtraia os produtos diagonais.",
    `O produto principal dá ${a * c}. Subtraia ${b}.`,
  ],
  "2-5": (a, b) => [
    `Ache y se x + y = ${a + b} e 2x + 3y = ${2 * a + 3 * b}.`,
    b,
    "Elimine x da segunda linha.",
    `Subtraia duas vezes a primeira igualdade da segunda. Resta y = ${2 * a + 3 * b} − ${2 * (a + b)}.`,
  ],
  "2-6": (a) => [
    `Quantas duplas sem cargos escolher entre ${a + 2} pessoas?`,
    ((a + 2) * (a + 1)) / 2,
    "A ordem não importa.",
    `Os ${(a + 2) * (a + 1)} pares ordenados contam cada dupla duas vezes. Divida por dois.`,
  ],
  "2-7": (a, b) => [
    `Qual o coeficiente de x em (1 + ${a}x)^${b}?`,
    a * b,
    "Escolha um único fator com x.",
    `Cada uma das ${b} posições possíveis contribui com ${a}x.`,
  ],
  "2-8": (a, b) => [
    `Entre ${a + b} ciclistas, ${a} também nadam. Qual a chance de um ciclista sorteado nadar? Use fração.`,
    a / (a + b),
    "Restrinja o universo aos ciclistas.",
    `Divida ${a} casos favoráveis pelos ${a + b} ciclistas.`,
  ],
  "2-9": (a, b) => [
    `Qual o volume da pirâmide de área de base ${3 * a} e altura ${b}?`,
    a * b,
    "Compare com o prisma.",
    `O prisma correspondente mede ${3 * a * b} em volume. Tome um terço.`,
  ],
  "2-10": (a) => [
    `Qual o coeficiente de π no volume de uma esfera de raio ${a}? Use fração.`,
    (4 * a ** 3) / 3,
    "O raio aparece ao cubo.",
    `Multiplique ${a ** 3} por quatro e divida por três.`,
  ],
  "2-11": (a, b) => [
    `No SAC, com principal ${100 * a * b}, prazo ${b} meses e taxa mensal de 1%, qual a primeira prestação sem tarifas?`,
    100 * a + a * b,
    "Some juros e amortização.",
    `A parcela do principal é ${100 * a}. Some juros de ${a * b} sobre o saldo inicial.`,
  ],
  "3-1": (a, b) => [
    `Qual a área do triângulo de vértices (0,0), (${a},0) e (1,${b * 2})?`,
    a * b,
    "Escolha a base horizontal.",
    `Multiplique a base ${a} pela altura ${2 * b} e divida por dois.`,
  ],
  "3-2": (a, b) => [
    `Qual a distância de (${a},1) à reta vertical x = −${b}?`,
    a + b,
    "O menor percurso é horizontal.",
    `Subtraia −${b} de ${a} e tome o valor absoluto.`,
  ],
  "3-3": (a, b) => [
    `Qual a coordenada x do centro de (x + ${a})² + y² = ${b * b}?`,
    -a,
    "Compare com a forma reduzida.",
    `O quadrado horizontal se anula quando x é o oposto de ${a}.`,
  ],
  "3-4": (a, b) => [
    `Qual a parte real de (${a} + ${b}i)i?`,
    -b,
    "Use i² = −1.",
    `Distribua i. O termo ${a}i é imaginário e ${b}i² vale −${b}.`,
  ],
  "3-5": (a, b, c) => [
    `Qual o resto de x² + ${a}x + ${b} na divisão por x − ${c}?`,
    c * c + a * c + b,
    "Use o teorema do resto.",
    `Avalie o polinômio em ${c}. Some ${c * c}, ${a * c} e ${b}.`,
  ],
  "3-6": (a, b) => [
    `Quantas raízes complexas com multiplicidade tem (x + 1)^${a}(x − 2)^${b}?`,
    a + b,
    "Some as multiplicidades.",
    `A raiz −1 aparece ${a} vezes e a raiz 2 aparece ${b} vezes.`,
  ],
  "3-7": (a, b) => [
    `Qual a variância populacional de ${a} e ${a + 2 * b}?`,
    b * b,
    "Calcule os desvios em relação ao centro.",
    `A média vale ${a + b}. Os desvios são opostos e têm módulo ${b}. A média de seus quadrados é ${b * b}.`,
  ],
  "3-8": (a) => [
    `Qual a chance de só caras em ${a} lançamentos independentes de moeda justa? Use fração.`,
    1 / 2 ** a,
    "Multiplique probabilidades.",
    `Uma entre ${2 ** a} sequências equiprováveis tem apenas caras.`,
  ],
  "3-9": (a, b) => [
    `Uma lâmpada de ${a * 10} W funciona ${b} h ao dia durante 10 dias. Quantos kWh consome?`,
    (a * b) / 10,
    "Converta potência para quilowatts.",
    `Multiplique ${a / 100} kW por ${b * 10} horas.`,
  ],
  "3-10": (a, b) => [
    `Qual a taxa instantânea de f(x) = ${a}x² em x = ${b}?`,
    2 * a * b,
    "Expanda o quociente de diferenças.",
    `Após cancelar h sobra ${a}(2x + h). No limite multiplique ${2 * a} por ${b}.`,
  ],
  "3-11": (a, b, c) => [
    `Qual a coordenada horizontal da soma dos vetores (${a},1), (−${b},3) e (${c},0)?`,
    a - b + c,
    "Some componente a componente.",
    `Some as abscissas ${a}, −${b} e ${c}.`,
  ],
  "6-1": (a, b) => [
    `Escreva em algarismos ${a} centenas e ${b} unidades.`,
    100 * a + b,
    "Deixe a casa das dezenas vazia com zero.",
    `Cada centena vale cem. Calcule ${a} × 100 + ${b}.`,
  ],
  "6-2": (a, b, c) => [
    `Uma feira tem ${a} caixas com ${b} peras cada e outras ${c} soltas. Quantas peras há?`,
    a * b + c,
    "Comece pelas caixas.",
    `Os grupos dão ${a * b} peras. Acrescente as ${c} avulsas.`,
  ],
  "6-3": (a, b) => [
    `Quantos quadrados unitários faltam para passar de um quadrado de lado ${a} a outro de lado ${a + b}?`,
    (a + b) ** 2 - a * a,
    "Compare áreas.",
    `Subtraia a área antiga ${a * a} da nova ${(a + b) ** 2}.`,
  ],
  "6-4": (a, b) => [
    `Qual o resto de ${a * b + 1} dividido por ${a}?`,
    1,
    "Procure o maior múltiplo que cabe.",
    `Após ${b} grupos de ${a}, você usou ${a * b}. Resta uma unidade.`,
  ],
  "6-5": (a, b) => [
    `Qual o numerador de uma fração equivalente a ${a}/${a + 1} com denominador ${(a + 1) * b}?`,
    a * b,
    "Descubra o fator de ampliação.",
    `O denominador foi multiplicado por ${b}. Para conservar a razão multiplique também ${a} por ${b}.`,
  ],
  "6-6": (a, b) => [
    `Quanto valem ${a * 10}% de ${b * 10}?`,
    a * b,
    "Divida o total em dez partes.",
    `Cada décimo vale ${b}. Tome ${a} desses décimos.`,
  ],
  "6-7": (a, b) => [
    `Uma sequência começa em ${a} e aumenta ${b} por termo. Qual o quarto termo?`,
    a + 3 * b,
    "Conte as mudanças.",
    `Do primeiro ao quarto há três passos. Some ${3 * b} ao termo inicial.`,
  ],
  "6-8": (a) => [
    `Quantas diagonais saem de um único vértice de um polígono convexo de ${a + 3} lados?`,
    a,
    "Exclua os vizinhos.",
    `Exclua o próprio vértice e seus dois vizinhos dos ${a + 3} vértices.`,
  ],
  "6-9": (a) => [
    `Uma pirâmide tem base de ${a + 3} lados. Quantos vértices há ao todo?`,
    a + 4,
    "Observe o topo.",
    `Conte os ${a + 3} vértices da base e o ápice.`,
  ],
  "6-10": (a, b) => [
    `Quantos minutos há em ${a} horas e ${b} minutos?`,
    60 * a + b,
    "Uma hora tem 60 minutos.",
    `Converta as horas em ${60 * a} minutos e acrescente ${b}.`,
  ],
  "6-11": (a, b) => [
    `Quantos metros de rodapé são necessários para uma sala de ${a} por ${b} m com porta de 1 m?`,
    2 * (a + b) - 1,
    "Desconte a abertura.",
    `O perímetro é duas vezes ${a + b}. Retire um metro da porta.`,
  ],
  "6-12": (a, b) => [
    `Há ${a} opções de entrada, ${b} pratos e duas sobremesas. Quantos menus completos de uma opção por etapa?`,
    2 * a * b,
    "Desenhe uma árvore de escolhas.",
    `Para as ${a * b} duplas iniciais, há duas terminações cada.`,
  ],
  "6-13": (a, b) => [
    `Em um gráfico cada símbolo vale ${a} votos. Quantos votos separam barras com ${b} e ${b + 3} símbolos?`,
    3 * a,
    "Compare os comprimentos.",
    `Três símbolos de diferença representam três vezes ${a} votos.`,
  ],
  "7-1": (a, b) => [
    `De −${a} °C até ${b} °C, quantos graus subiu?`,
    a + b,
    "Passe pelo zero.",
    `Suba ${a} até zero e mais ${b} até a temperatura final.`,
  ],
  "7-2": (a) => [
    `Calcule (−${a})³.`,
    -(a ** 3),
    "Separe magnitude e sinal.",
    `Dois fatores negativos dão ${a * a} positivo. Multiplique por −${a}.`,
  ],
  "7-3": (a, b) => [
    `Uma tarefa exige ${2 * a * b} horas de trabalho. Em quantas horas ${a} profissionais igualmente rápidos a completam em paralelo?`,
    2 * b,
    "O total de horas de trabalho fica fixo.",
    `Distribua ${2 * a * b} horas igualmente entre ${a} pessoas.`,
  ],
  "7-4": (a, b) => [
    `Um preço de ${10 * a} reais cai em ${b * 10}%. Qual o novo preço?`,
    a * (10 - b),
    "Calcule o desconto primeiro.",
    `Um décimo é ${a}. Retire ${a * b} reais do valor inicial.`,
  ],
  "7-5": (a, b, c) => [
    `Resolva ${a}x + ${b} = ${a * c + b}.`,
    c,
    "Desfaça a adição.",
    `Subtraia ${b} dos dois membros. Divida ${a * c} por ${a}.`,
  ],
  "7-6": (a, b) => [
    `Qual a ordenada de (${a}, −${b}) após uma meia-volta na origem?`,
    b,
    "Inverta as duas coordenadas.",
    `A rotação transforma (x,y) em (−x,−y), invertendo o sinal de −${b}.`,
  ],
  "7-7": (a, b) => [
    `Uma roda de raio ${a} m dá ${b} voltas. Qual o coeficiente de π da distância em metros sem deslizar?`,
    2 * a * b,
    "Use o diâmetro.",
    `Uma volta mede ${2 * a}π metros. Multiplique por ${b}.`,
  ],
  "7-8": (a) => [
    `Quantos graus mede a soma dos ângulos internos de um polígono convexo de ${a + 3} lados?`,
    (a + 1) * 180,
    "Triangule a partir de um vértice.",
    `Obtenha ${a + 1} triângulos de 180° cada.`,
  ],
  "7-9": (a, b, c) => [
    `Volume em litros de um bloco de ${a} por ${b} por ${c} dm?`,
    a * b * c,
    "Relacione dm³ e litro.",
    `A base tem ${a * b} dm². Multiplique pela altura ${c}. Cada dm³ equivale a um litro.`,
  ],
  "7-10": (a, b) => [
    `A média de dois valores é ${a + b}. Se um é ${a}, qual o outro?`,
    a + 2 * b,
    "Recupere a soma.",
    `O total vale ${2 * (a + b)}. Retire o conhecido ${a}.`,
  ],
  "8-1": (a) => [
    `Qual o numerador da fração com denominador 9 que representa 0,${a}${a}${a}… com período ${a}?`,
    a,
    "Multiplique a dízima por dez.",
    `Ao subtrair x de 10x, a parte repetida some e 9x vale ${a}.`,
  ],
  "8-2": (a, b) => [
    `Que expoente tem a potência de dez resultante de 10^${a} ÷ 10^${b}?`,
    a - b,
    "Cancele fatores de dez.",
    `Na divisão de potências de mesma base subtraímos ${b} de ${a}.`,
  ],
  "8-3": (a, b) => [
    `Uma mercadoria de R$ 100 sofre aumentos sucessivos de ${10 * a}% e ${10 * b}%. Quanto custa?`,
    (10 + a) * (10 + b),
    "Atualize a base.",
    `O novo preço de ${100 + 10 * a} é multiplicado por ${(10 + b) / 10}.`,
  ],
  "8-4": (a, b) => [
    `Qual o termo constante de (x − ${a})(x + ${b})?`,
    -a * b,
    "Substitua x por zero.",
    `Os termos com x somem. Multiplique −${a} por ${b}.`,
  ],
  "8-5": (a, b) => [
    `Resolva x no sistema x + y = ${a + b} e x − y = ${a - b}.`,
    a,
    "Cancele y.",
    `Somar as equações dá 2x = ${2 * a}. Divida por dois.`,
  ],
  "8-6": (a, b) => [
    `Uma sequência começa em ${a}. Cada termo dobra o anterior e soma ${b}. Qual o terceiro termo?`,
    4 * a + 3 * b,
    "Aplique duas atualizações.",
    `O segundo é ${2 * a + b}. Dobre esse valor e acrescente ${b}.`,
  ],
  "8-7": (a) => [
    `Quantos graus mede o ângulo total se sua bissetriz forma com um lado ${a * 9} graus?`,
    18 * a,
    "As duas partes são iguais.",
    `Some duas aberturas de ${9 * a} graus.`,
  ],
  "8-8": (a) => [
    `Qual o coeficiente de π da área de um círculo de diâmetro ${2 * a}?`,
    a * a,
    "Calcule o raio.",
    `Divida o diâmetro por dois e eleve ${a} ao quadrado.`,
  ],
  "8-9": (a, b) => [
    `Qual a mediana de ${a + b}, ${a}, ${a + b + 4}?`,
    a + b,
    "Ordene os dados.",
    `O menor é ${a}, o maior é ${a + b + 4}. Fica o valor intermediário.`,
  ],
  "9-1": (a, b) => [
    `Quantos inteiros há no intervalo [−${a},${b})?`,
    a + b,
    "Inclua somente a fronteira esquerda.",
    `São ${a} negativos e ${b} não negativos, contando o zero.`,
  ],
  "9-2": (a, b) => [
    `Quanto rendem R$ ${100 * a} a ${b}% por período em 3 períodos simples?`,
    3 * a * b,
    "Não inclua o capital no rendimento.",
    `Em cada período entram ${a * b} reais. Triplique os juros.`,
  ],
  "9-3": (a, b) => [
    `Simplifique (x² − ${a * a})/(x − ${a}) e avalie em x = ${a + b}.`,
    2 * a + b,
    "Fatore o numerador.",
    `Cancele o fator x − ${a}, não nulo nessa entrada. Some ${a} à entrada.`,
  ],
  "9-4": (a, b) => [
    `Qual a soma das raízes de x² − ${a + b}x + ${a * b} = 0?`,
    a + b,
    "Compare com o produto de fatores lineares.",
    `O oposto do coeficiente linear dividido pelo líder 1 fornece a soma. As raízes são ${a} e ${b}.`,
  ],
  "9-5": (a, b, c) => [
    `Para f(x) = ${a}x − ${b}, calcule f(−${c}).`,
    -a * c - b,
    "Use parênteses na entrada.",
    `O produto dá −${a * c}. Subtraia mais ${b}.`,
  ],
  "9-6": (a, b) => [
    `Quantos km/h em um percurso de ${a * b * 10} km em ${b} h?`,
    10 * a,
    "Divida distância por tempo.",
    `Distribua os ${10 * a * b} km pelos ${b} intervalos de uma hora.`,
  ],
  "9-7": (a) => [
    `Qual a hipotenusa com catetos ${3 * a} e ${4 * a}?`,
    5 * a,
    "Aplique Pitágoras.",
    `A soma dos quadrados é ${25 * a * a}. Extraia a raiz positiva.`,
  ],
  "9-8": (a, b) => [
    `Uma rampa sobe ${a} metros numa projeção horizontal de ${2 * b} metros. Calcule a tangente em fração ou decimal.`,
    a / (2 * b),
    "Use o cateto adjacente, não a hipotenusa.",
    `Divida a altura ${a} pela projeção ${2 * b}.`,
  ],
  "9-9": (a, b) => [
    `Qual a abscissa do ponto médio entre (${2 * a},1) e (${2 * b},5)?`,
    a + b,
    "Considere só as coordenadas horizontais.",
    `A soma ${2 * (a + b)} deve ser dividida por dois.`,
  ],
  "9-10": (a, b) => [
    `Há ${a} fichas azuis e ${b} brancas. Sem reposição, após retirar uma azul, qual a probabilidade de outra azul? Use fração.`,
    (a - 1) / (a + b - 1),
    "Atualize o total.",
    `Restam ${a - 1} azuis entre ${a + b - 1} fichas. Divida os dois números.`,
  ],
};
export function drill(id: string, seed: number) {
  if (
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed >= 343 ||
    !Object.hasOwn(generators, id)
  )
    throw new RangeError();
  const [prompt, answer, solutionHint, solution] = generators[id](
    (seed % 7) + 2,
    (Math.floor(seed / 7) % 7) + 2,
    Math.floor(seed / 49) + 2,
  );
  return { prompt, answer, solutionHint, solution };
}
export function numeric(raw: string) {
  const normalized = raw.trim().replace("−", "-").replace(",", ".");
  if (!/^[+-]?\d+(?:\.\d+)?(?:\/[+-]?\d+)?$/.test(normalized)) return NaN;
  const [n, d = 1] = normalized.split("/").map(Number);
  return d !== 0 ? n / d : NaN;
}
