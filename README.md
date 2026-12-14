# My Training — ABCD | v1.1

Aplicativo web progressivo (PWA), em português, desenvolvido para uso pessoal no iPhone. Não necessita de servidor de banco de dados, conta de usuário ou assinatura. O plano reproduz os 22 exercícios e as três fases da planilha ABCD de recomposição corporal.

## 1. Publicar gratuitamente pelo GitHub Pages

1. Extraia o arquivo ZIP no computador. Mantenha todos os arquivos juntos, incluindo `index.html`, `app.js`, `plan.js`, `style.css`, `sw.js`, `manifest.webmanifest`, os dois ícones e `.nojekyll`.
2. Acesse https://github.com e crie uma conta, caso ainda não possua uma.
3. Crie um novo repositório público chamado `my-training` (https://github.com/new). O código será público; os registros de treino não serão enviados ao repositório. Não envie backups JSON ou CSV pessoais.
4. Na página do repositório, use Add file → Upload files (ou "uploading an existing file") e arraste os arquivos extraídos, diretamente para a raiz. Confirme em Commit changes. Não envie somente o ZIP.
5. Vá a Settings → Pages. Em Build and deployment, Source: Deploy from a branch; Branch: main; pasta /(root). Clique em Save.
6. Depois que o GitHub indicar que o site está publicado, abra o endereço que aparecer na tela Pages. O formato habitual é `https://SEU-USUARIO.github.io/my-training/`.
7. Abra esse endereço no Safari do iPhone. Toque em Compartilhar → Adicionar à Tela de Início → habilite Abrir como App Web (quando apresentado) → Adicionar. Abra o ícone My Training. Para garantir que o cache foi instalado, abra uma vez com internet e teste novamente no modo avião.

Referências oficiais: https://docs.github.com/en/pages/quickstart e https://support.apple.com/guide/iphone/iphea86e5236/ios

## 2. Utilizar no treino

- Em Ajustes, defina o início do ciclo (a mesma data usada no Dashboard treino do Excel, célula B5). A referência de peso de 90 kg não será registrada como uma pesagem real.
- Escolha a data e o treino A/B/C/D. Toque no exercício. Digite kg e repetições; toque no círculo da série para confirmá-la. O cronômetro inicia automaticamente se habilitado. O botão para repetir os valores anteriores não marca as séries como concluídas.
- Informe o RIR da última série, quando possível. A planilha e o aplicativo contam somente séries de trabalho confirmadas. Use kg por halter; carga total incluindo barra, quando aplicável; carga indicada na máquina; em exercício unilateral, carga e repetições de um lado. Mantenha o mesmo padrão.
- Finalize a sessão. Rascunhos permanecem salvos e podem ser reabertos no Histórico. Existe uma sessão por data e divisão de treino; se abrir novamente a mesma combinação, edita a sessão existente.
- Evolução: selecione a semana, o grupo muscular e o exercício. As séries confirmadas, inclusive de rascunhos, entram nos indicadores. Carga × repetições é um indicador de trabalho externo, não uma medida direta de hipertrofia.
- Cardio: na tela Treino, escolha a data (inclusive sem musculação), informe o total diário em minutos e salve. Para acrescentar outra atividade no mesmo dia, edite o total. Em Evolução, selecione a semana para ver o acumulado, os dias de atividade e a referência de 40–60, 60–90 ou 90–150 min conforme a fase. As semanas seguem a data inicial do ciclo.
- Corpo: registre suas pesagens e circunferências reais, preferencialmente em condições semelhantes. Salve as medidas. É possível editar e excluir registros.
- Após a semana 12, a última fase continua como referência até a revisão do plano. Não aumente carga automaticamente se a técnica ou recuperação estiverem inadequadas.

## 3. Transferência para o Excel original

Em Ajustes, escolha o intervalo de datas. Use apenas intervalos ainda não importados, para evitar duplicatas.

Na aba **Registro treino**:
1. Localize a primeira linha de registro vazia (a primeira possível é 7).
2. Toque em "Copiar A:B" no aplicativo; cole na coluna A dessa linha no Excel.
3. Sem alterar o intervalo de datas ou os registros no aplicativo, toque em "Copiar D:K" e cole na coluna D da MESMA linha.
4. Não sobrescreva as colunas C e L:R, que contêm fórmulas. Os nomes dos exercícios coincidem com a tabela original.
5. Alternativa: baixe o CSV, abra no Excel, copie somente A:B e D:K sem os cabeçalhos. O CSV usa ponto e vírgula e vírgula decimal, e datas DD/MM/AAAA. Confira se Excel interpretou as datas e números como valores, não texto. Se necessário, utilize Dados → De Texto/CSV e selecione o delimitador ; e a localidade Português (Brasil).

Na aba **Registro corporal**, cole os dados copiados com "Copiar A:G" na primeira linha vazia (a partir da linha 7). Ou abra o CSV corporal e copie as sete colunas sem cabeçalho.

O CSV de cardio contém data, minutos diários e semana do ciclo. Pode ser aberto separadamente no Excel; não preenche automaticamente a aba Plano 12 semanas.

O arquivo Excel comporta 800 registros de treino e 200 corporais na versão original, e o dashboard acompanha 26 semanas desde a data inicial. Não há sincronização automática, importação de registros antigos nem conexão com Apple Saúde.

## 4. Dados, offline e backup

Os registros ficam no armazenamento local do navegador (IndexedDB; fallback localStorage se necessário). O service worker guarda os arquivos do aplicativo para uso offline após o primeiro carregamento bem-sucedido por HTTPS. O aplicativo não usa bibliotecas ou serviços externos.

Faça backups JSON regulares em Ajustes → Salvar backup completo. Guarde-os em local privado, como iCloud Drive ou OneDrive. O backup inclui rascunhos, séries, cardio e medidas e pode ser restaurado. Restaurar substitui os dados locais existentes. O CSV não substitui o backup.

Não há garantia absoluta de persistência: limpar dados do Safari, remover o app, trocar aparelho ou pressão de armazenamento pode eliminar os registros. Abra sempre o mesmo endereço/app. Em Ajustes, pode solicitar armazenamento persistente, dependendo do navegador.

O cronômetro usa o relógio do sistema e recalcula ao retornar à tela, porém alertas com o iPhone bloqueado ou app em segundo plano não são garantidos.

## 5. Teste local no Windows (opcional)

Com Python instalado, abra o terminal dentro da pasta extraída e execute:

```sh
python -m http.server 8000
```

Abra http://localhost:8000 no navegador do computador. Isso permite testar localmente; a instalação e o cache offline no iPhone requerem hospedagem HTTPS, como GitHub Pages. Não abra o index.html diretamente pelo app Arquivos do iPhone para instalar.

## 6. Atualização e manutenção

Para atualizar de v1.0, faça backup JSON no aplicativo, envie os arquivos desta versão para a raiz do MESMO repositório e mantenha o mesmo endereço. A estrutura de armazenamento mantém compatibilidade com os backups anteriores. Feche e reabra o app após a publicação, com internet, e confira se a seção Cardio do dia aparece. Se os registros não estiverem presentes, restaure o backup. Não desinstale nem limpe dados do Safari para atualizar.


`plan.js`: exercícios, grupos e periodização. `app.js`: interface, dados, indicadores, exportação. `style.css`: visual. `manifest.webmanifest`: instalação. `sw.js`: cache. Se alterar arquivos, altere também o identificador CACHE em sw.js para publicar uma nova versão. Antes de atualizar, exporte backup. Não altere os identificadores de exercícios sem migrar os registros existentes.

Validação realizada: sintaxe JavaScript; interface em navegador Chromium com viewport móvel e armazenamento simulado; confirmação de séries, volume, indicadores por grupo, registro corporal, formato de exportação e normalização de backup. A instalação real no Safari, persistência IndexedDB e cache offline não foram testados neste ambiente, pois a navegação em servidor local estava bloqueada. Teste essas funcionalidades no iPhone antes de depender exclusivamente do app.
