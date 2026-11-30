## Backend Supabase e Stripe

A configuração de produção do Veto+ está em [`../../supabase/README.md`](../../supabase/README.md).
Preenche [`supabase-config.js`](./supabase-config.js) com o Project URL e a
chave pública `anon` do Supabase. Nunca coloques neste ficheiro uma chave
`service_role` ou um segredo Stripe.

O estado da subscrição e o limite de cinco contas são confirmados no servidor.
O `localStorage` do protótipo é apenas uma cache dos resultados locais e nunca
deve decidir se um plano está pago.

## Login Google em desenvolvimento local

O cliente OAuth usado atualmente no `app.js` é:

```text
937297986746-k81vu89sv318tkvmv6ev8e2ht7dt3r82.apps.googleusercontent.com
```

Para testar o scan localmente, na Google Cloud Console abre **APIs e serviços → Credenciais**, edita esse cliente OAuth do tipo **Aplicação Web** e adiciona em **Origens JavaScript autorizadas**:

```text
http://127.0.0.1:8765
http://localhost:8765
```

Não acrescentes `/mvp/prototipo/index.html` neste campo: a origem inclui apenas protocolo, domínio e porta. Usa no browser o mesmo endereço que autorizaste. Se aparecer `Access blocked`, confirma também que a conta Google está em **Utilizadores de teste** no ecrã de consentimento OAuth.

No Stripe, configura os preços e o webhook seguindo o guia em
[`../../supabase/README.md`](../../supabase/README.md).

## Testar o Veto+ sem pagar (só em localhost)

Abre a app com `?plus=demo` no endereço, por exemplo
`http://localhost:8000/prototipo/index.html?plus=demo`. O Veto+ fica ativo neste
browser, sem Stripe e sem linha no Supabase. Para desligar, abre com `?plus=off`
ou usa **Desativar o modo de demonstração** no menu do Veto+.

Isto só funciona em `localhost`, `127.0.0.1` e `::1`. No site publicado o
parâmetro é ignorado: lá, o Veto+ vem sempre da subscrição no Supabase.

## Testar uma subscrição

1. Abra `http://localhost:8000/prototipo/index.html`.
2. Ligue uma conta Gmail através do botão de login.
3. Na página inicial, carregue em **Ver o Veto+**.
4. Escolha o plano mensal ou anual.
5. No checkout Stripe, use:

   ```text
   Cartão: 4242 4242 4242 4242
   Validade: qualquer data futura
   CVC: qualquer valor válido
   ```

6. Termine o checkout.
7. O Stripe deve redirecionar para a aplicação.
8. Confirme que aparece a mensagem **Veto+ ativo**.
9. Carregue em **Adicionar outra conta** para testar a análise de várias contas.

O checkout fica associado à conta Google autenticada no Supabase. A conta
Google usada para analisar o Gmail continua a ser autorizada separadamente.

## Testar várias contas

Com o Veto+ ativo:

1. Abra a página **Resultados**.
2. Escolha **Adicionar outra conta**.
3. Autorize outra conta Google.
4. Escolha a conta pretendida no seletor do Google.
5. Volte à aplicação e confirme que as contas aparecem juntas.

É possível adicionar até 5 contas. A associação das contas fica no Supabase,
enquanto os resultados detalhados continuam neste dispositivo. Depois de uma
análise, a conta analisada fica selecionada por defeito; o botão **Todas as
contas** mostra a agregação sem duplicar empresas.

## Monitorização contínua

No Início, o bloco **O que mudou desde a tua última visita** mostra as empresas novas depois de uma análise nova e as notícias novas sobre as tuas empresas. Não é preciso ligar nada e não vigia o Gmail entre análises: compara só o que já está no dispositivo. A primeira análise fica como referência.

**Respostas aos pedidos.** Nos pedidos enviados pelo Veto, o Veto vê se a empresa respondeu: no fim de cada análise, ou em **Pedidos › Ver se responderam** (pede o acesso de leitura e revoga-o a seguir). Abre só a conversa de cada pedido e lê o remetente, a data, o cabeçalho `Auto-Submitted` e o excerto que o Gmail mostra na lista (cerca de 200 caracteres), que é classificado no dispositivo e descartado. Um pedido de mais informação (por exemplo, identidade) mantém o pedido em curso; uma confirmação de receção, ou uma resposta nas primeiras 48 horas que não diga nada de concreto, fica como nota; as outras respostas concluem o pedido como «Respondeu», com um resultado sugerido para confirmares. Se o prazo passar sem confirmares o resultado, o Veto pergunta se a resposta resolveu o pedido. Um email devolvido (`mailer-daemon`) avisa que o endereço pode estar errado. Para testar: envia um pedido para um segundo email teu (muda o campo **Para** no ecrã de revisão), responde desse email (por exemplo, «Em anexo seguem os seus dados») e carrega em **Ver se responderam**.

No computador, a verificação é feita quando a app abre, volta a ficar visível ou quando carregas em **Verificar agora**. O navegador não consegue garantir uma tarefa em segundo plano quando a página está fechada. A permissão de notificações pode ser revogada nas definições do navegador e a monitorização pode ser desligada na própria página.

## Estado local da análise

Os resultados da análise e os pedidos são guardados no `localStorage` do navegador:

```text
veto.prototipo.v2                      estado em uso (empresas, pedidos, contas, monitorização)
veto.prototipo.v2.conta.<email>        reserva da conta Veto que saiu sem apagar os dados
veto.prototipo.v2.conta.sem-dono       reserva de dados antigos sem conta associada
```

Os resultados pertencem à conta Veto com que se entrou (o `id` e o email ficam
em `donoVeto` e `donoEmail`). Ao sair da conta sem apagar nada, o estado em uso
é esvaziado e guardado na reserva dessa conta; ao entrar outra vez com a mesma
conta (também por outro método de início de sessão, desde que o email seja o
mesmo), a reserva volta ao estado em uso e não é preciso analisar de novo.
Quem entra com outra conta nunca vê os dados desta, e as reservas das outras
contas não se perdem. **Sair e apagar os dados deste dispositivo** e **Apagar
tudo deste dispositivo** removem o estado em uso e todas as reservas.

Nada disto vai para o servidor: o Supabase continua a guardar só a identidade
da conta, a subscrição e as contas Gmail associadas.

O estado real do Veto+ não depende destas chaves: é recuperado do Supabase depois
de iniciar sessão com a mesma conta Google.

## Versão carregada

Em **Definições** (fim da página) aparece «Versão do protótipo», por exemplo
`2026-11-30.1 (app 1.32 · plus 2.9 · textos 1.12)`. A mesma linha vai para a
consola do navegador. Serve para confirmar se o navegador carregou os ficheiros
novos (depois de mudar o código, atualizar com Ctrl+Shift+R).

Os `<script>` do `index.html` e do `privacidade.html` levam o número da versão
no endereço (`app.js?v=1.32`). Quando mudares um destes ficheiros, sobe a versão
no próprio ficheiro e no `?v=`: assim o navegador descarrega o ficheiro novo em
vez de usar o que tem guardado.

## Gestão e cancelamento

O botão de gestão não cancela uma subscrição Stripe. O cancelamento deve ser
ligado ao portal de cliente Stripe quando este for configurado.

O `PORTAL_URL` está vazio por defeito. O portal de cliente Stripe não está configurado neste protótipo.

## Limitações importantes

Antes de aceitar pagamentos reais, é obrigatório publicar as Edge Functions,
configurar o webhook Stripe e preencher as variáveis secretas no Supabase.
Os resultados detalhados da análise ainda não são sincronizados entre
dispositivos.

Não colocar chaves secretas Stripe no código do navegador. Os segredos ficam
apenas nas Edge Functions do Supabase.
