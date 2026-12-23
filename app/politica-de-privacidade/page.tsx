import type { Metadata } from "next";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { LegalDocument } from "@/components/legal/document-layout";

export const metadata: Metadata = { title: "Política de Privacidade" };

const sections = [
  { id: "introducao", title: "1. Introdução" },
  { id: "controlador", title: "2. Quem é responsável pelo tratamento" },
  { id: "dados-coletados", title: "3. Quais dados coletamos" },
  { id: "finalidade", title: "4. Finalidade do tratamento" },
  { id: "asaas", title: "5. Processamento de pagamentos — Asaas" },
  { id: "transparencia", title: "6. Transparência e prestação de contas" },
  { id: "supabase", title: "7. Armazenamento — Supabase" },
  { id: "compartilhamento", title: "8. Compartilhamento de dados" },
  { id: "cookies", title: "9. Cookies e tecnologias semelhantes" },
  { id: "seguranca", title: "10. Segurança das informações" },
  { id: "retencao", title: "11. Retenção e exclusão" },
  { id: "direitos", title: "12. Direitos dos titulares" },
  { id: "transferencia", title: "13. Transferência internacional" },
  { id: "criancas", title: "14. Dados de crianças e adolescentes" },
  { id: "marketing", title: "15. Comunicações e marketing" },
  { id: "incidentes", title: "16. Incidentes de segurança" },
  { id: "alteracoes", title: "17. Alterações da política" },
  { id: "contato", title: "18. Contato e solicitações LGPD" },
];

export default function PrivacyPage() {
  return (
    <>
      <Header />
      <LegalDocument
        title="Política de Privacidade e Proteção de Dados"
        subtitle="Movidos pela Fé — Plataforma de Doações"
        sections={sections}
        lastUpdated="04 de dezembro de 2026"
      >
        <section id="introducao">
          <h2>1. Introdução</h2>
          <p>
            A plataforma Movidos pela Fé está comprometida com a privacidade, a transparência e a proteção dos dados pessoais de seus usuários. Esta Política de Privacidade explica como coletamos, utilizamos, armazenamos, compartilhamos, protegemos e eliminamos dados pessoais, em conformidade com a Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018).
          </p>
        </section>

        <section id="controlador">
          <h2>2. Quem é responsável pelo tratamento</h2>
          <p>
            O controlador dos dados pessoais coletados na plataforma é:<br/>
            <strong>Nome da plataforma:</strong> Movidos pela Fé<br/>
            <strong>Razão social:</strong> [PREENCHER RAZÃO SOCIAL]<br/>
            <strong>CNPJ:</strong> [PREENCHER CNPJ]<br/>
            <strong>Endereço:</strong> [PREENCHER ENDEREÇO]<br/>
            <strong>E-mail oficial:</strong> [PREENCHER E-MAIL]<br/>
            <strong>Canal de privacidade:</strong> [PREENCHER CANAL DE PRIVACIDADE]
          </p>
          <p>
            Fornecedores que processam dados em nome da plataforma (como o intermediador de pagamentos Asaas e o provedor de infraestrutura Supabase) atuam como operadores ou controladores independentes, conforme cada operação, com responsabilidades próprias definidas em suas políticas de privacidade.
          </p>
        </section>

        <section id="dados-coletados">
          <h2>3. Quais dados coletamos</h2>
          <p>
            A plataforma coleta apenas os dados efetivamente solicitados ou registrados em seus formulários e funcionalidades:
          </p>
          <h3>Dados de identificação</h3>
          <ul>
            <li>Nome completo;</li>
            <li>E-mail;</li>
            <li>CPF, quando solicitado;</li>
            <li>Telefone.</li>
          </ul>
          <h3>Dados da doação</h3>
          <ul>
            <li>Valor doado;</li>
            <li>Campanha selecionada;</li>
            <li>Data da transação;</li>
            <li>Método de pagamento;</li>
            <li>Identificador da transação;</li>
            <li>Situação do pagamento.</li>
          </ul>
          <h3>Dados técnicos</h3>
          <ul>
            <li>Endereço IP;</li>
            <li>Navegador;</li>
            <li>Sistema operacional;</li>
            <li>Data e horário de acesso;</li>
            <li>Cookies e identificadores técnicos.</li>
          </ul>
          <h3>Dados de atendimento</h3>
          <ul>
            <li>Mensagens enviadas;</li>
            <li>Solicitações;</li>
            <li>Reclamações;</li>
            <li>Informações fornecidas voluntariamente.</li>
          </ul>
          <p>
            A plataforma não declara coletar dados que não são solicitados ou registrados pelo sistema.
          </p>
        </section>

        <section id="finalidade">
          <h2>4. Finalidade do tratamento</h2>
          <p>
            Os dados pessoais podem ser utilizados para as seguintes finalidades, com a respectiva base legal:
          </p>
          <ul>
            <li>Processar e identificar doações — execução de contrato ou procedimentos preliminares;</li>
            <li>Confirmar pagamentos — execução de contrato;</li>
            <li>Prevenir fraudes — legítimo interesse devidamente avaliado;</li>
            <li>Atender solicitações — execução de contrato;</li>
            <li>Manter registros financeiros — cumprimento de obrigação legal;</li>
            <li>Cumprir obrigações legais — cumprimento de obrigação legal;</li>
            <li>Garantir segurança — legítimo interesse devidamente avaliado;</li>
            <li>Administrar campanhas — execução de contrato;</li>
            <li>Melhorar a experiência de navegação — legítimo interesse devidamente avaliado.</li>
          </ul>
          <p>
            O consentimento não é utilizado como justificativa genérica para todas as operações.
          </p>
        </section>

        <section id="asaas">
          <h2>5. Processamento de pagamentos — Asaas</h2>
          <p>
            A plataforma utiliza o Asaas como provedor de processamento de pagamentos, quando integrado e habilitado.
          </p>
          <ul>
            <li>Os dados necessários para processar a transação podem ser compartilhados com o provedor.</li>
            <li>O provedor poderá realizar validações financeiras e antifraude.</li>
            <li>Os pagamentos podem envolver Pix e cartão de crédito, conforme disponibilidade.</li>
            <li>Os dados de pagamento são tratados conforme as políticas e responsabilidades do provedor.</li>
            <li>A plataforma não armazena números completos de cartões, códigos de segurança ou credenciais financeiras.</li>
            <li>A confirmação de pagamento depende dos mecanismos oficiais de comunicação do provedor.</li>
          </ul>
          <p>
            O doador deve consultar a política de privacidade oficial do Asaas para saber como seus dados são tratados pelo provedor.
          </p>
        </section>

        <section id="transparencia">
          <h2>6. Transparência e prestação de contas</h2>
          <p>
            A plataforma está comprometida com a transparência em todas as etapas do processo de doação. Abaixo, apresentamos de forma clara como os valores são apurados, taxas de pagamento, custos operacionais e valores efetivamente destinados às campanhas.
          </p>
          <ul>
            <li>
              <span className="font-semibold">Recebimento dos recursos:</span> o dinheiro das doações é recebido diretamente pela conta do intermediador de pagamentos (Asaas) pertencente ao proprietário do projeto. A plataforma não custodia, recebe ou movimenta dinheiro em nome de terceiros.
            </li>
            <li>
              <span className="font-semibold">Valores arrecadados:</span> consideram somente doações com status confirmado (<span className="font-semibold">CONFIRMED</span> ou <span className="font-semibold">RECEIVED</span>) pelo intermediador de pagamentos, registrados no banco de dados da plataforma.
            </li>
            <li>
              <span className="font-semibold">Doações pendentes:</span> doações ainda em análise pelo intermediador de pagamentos (<span className="font-semibold">PENDING</span>), que não são contabilizadas como arrecadadas até a confirmação do pagamento.
            </li>
            <li>
              <span className="font-semibold">Doações não concluídas:</span> doações canceladas, expiradas ou estornadas não são incluídas no total arrecadado.
            </li>
            <li>
              <span className="font-semibold">Taxas de pagamento:</span> o intermediador de pagamentos (Asaas) pode cobrar taxas sobre cada transação, conforme suas próprias tabelas de preços. Essas taxas são descontadas do valor bruto da doação antes do repasse ao beneficiário.
            </li>
            <li>
              <span className="font-semibold">Custos operacionais:</span> a plataforma pode reter percentuais para cobrir custos de manutenção, hospedagem, desenvolvimento e suporte operacional. Esses valores são definidos pelo proprietário do projeto e não são repassados às campanhas beneficiárias.
            </li>
            <li>
              <span className="font-semibold">Valores destinados às campanhas:</span> o valor efetivamente destinado a cada campanha é o total arrecadado confirmado, deduzido das taxas do intermediador de pagamentos e dos custos operacionais aplicáveis, conforme definido pelo proprietário do projeto.
            </li>
            <li>
              <span className="font-semibold">Dados de cartão:</span> a plataforma não armazena números completos de cartões, códigos de segurança ou credenciais financeiras. Esses dados são tratados exclusivamente pelo intermediador de pagamentos.
            </li>
          </ul>
          <p>
            Para consultar os valores atualizados de arrecadação, doações confirmadas e pendentes, acesse o painel administrativo da plataforma. Todas as informações financeiras são reais e vinculadas ao banco de dados do sistema.
          </p>
        </section>

        <section id="supabase">
          <h2>6. Armazenamento — Supabase</h2>
          <p>
            A plataforma utiliza o Supabase para armazenamento e gerenciamento de informações, conforme a arquitetura do sistema.
          </p>
          <ul>
            <li>Armazenamento de registros de doações;</li>
            <li>Dados cadastrais, quando existentes;</li>
            <li>Informações de campanhas;</li>
            <li>Registros necessários à operação;</li>
            <li>Controles de acesso;</li>
            <li>Políticas de segurança aplicáveis.</li>
          </ul>
          <p>
            Esta política não divulga chaves, credenciais, nomes de tabelas internas ou detalhes que comprometam a segurança. Não se afirma que todos os dados estão criptografados ou que existe determinada certificação sem comprovação.
          </p>
        </section>

        <section id="compartilhamento">
          <h2>7. Compartilhamento de dados</h2>
          <p>
            Dados poderão ser compartilhados, quando necessário, com:
          </p>
          <ul>
            <li>Asaas e instituições financeiras envolvidas, para processamento de pagamentos;</li>
            <li>Supabase e fornecedores de infraestrutura, para armazenamento e hospedagem;</li>
            <li>Prestadores de serviços tecnológicos, para operação da plataforma;</li>
            <li>Autoridades públicas, mediante obrigação legal;</li>
            <li>Prestadores de atendimento e segurança.</li>
          </ul>
          <p>
            Cada compartilhamento tem finalidade específica e limites de acesso definidos. A plataforma não autoriza a comercialização de dados pessoais.
          </p>
        </section>

        <section id="cookies">
          <h2>8. Cookies e tecnologias semelhantes</h2>
          <p>
            A plataforma utiliza cookies e tecnologias semelhantes apenas quando essenciais ao funcionamento do site (como sessão e autenticação). Cookies não essenciais, analíticos ou de marketing são utilizados somente se implementados e com o devido consentimento do usuário.
          </p>
          <p>
            Quando aplicável, o usuário poderá aceitar ou rejeitar cookies não essenciais e alterar suas preferências posteriormente. Ferramentas de rastreamento não essenciais não são carregadas antes da autorização, quando o consentimento for a base legal aplicável.
          </p>
          <p>
            A plataforma não declara utilizar ferramentas como Google Analytics ou Meta Pixel sem verificação prévia do projeto.
          </p>
        </section>

        <section id="seguranca">
          <h2>9. Segurança das informações</h2>
          <p>
            São adotadas medidas de segurança efetivas, incluindo:
          </p>
          <ul>
            <li>HTTPS para comunicação criptografada;</li>
            <li>Controle de acesso a dados e sistemas;</li>
            <li>Proteção de credenciais e segredos;</li>
            <li>Validação de entradas de formulários;</li>
            <li>Proteção das APIs contra acessos não autorizados;</li>
            <li>Políticas de acesso ao banco de dados (RLS);</li>
            <li>Monitoramento de atividades suspeitas;</li>
            <li>Controle de permissões administrativas.</li>
          </ul>
          <p>
            Esta política reflete a implementação real da plataforma.
          </p>
        </section>

        <section id="retencao">
          <h2>10. Retenção e exclusão</h2>
          <p>
            Os dados são armazenados pelo período necessário para suas finalidades, observando obrigações legais, regulatórias, prevenção a fraudes e exercício regular de direitos.
          </p>
          <p>
            Solicitações de exclusão poderão estar sujeitas às hipóteses legais de conservação de dados. Não se promete exclusão imediata de registros financeiros que precisem ser legalmente preservados.
          </p>
        </section>

        <section id="direitos">
          <h2>11. Direitos dos titulares</h2>
          <p>
            O titular dos dados possui os direitos previstos na LGPD, incluindo:
          </p>
          <ul>
            <li>Confirmação da existência de tratamento;</li>
            <li>Acesso aos dados;</li>
            <li>Correção de informações incompletas, inexatas ou desatualizadas;</li>
            <li>Anonimização, bloqueio ou eliminação, quando cabível;</li>
            <li>Portabilidade, conforme regulamentação aplicável;</li>
            <li>Informação sobre entidades com as quais os dados foram compartilhados;</li>
            <li>Revogação do consentimento;</li>
            <li>Oposição ao tratamento, nas hipóteses legais;</li>
            <li>Revisão de decisões automatizadas, quando aplicável.</li>
          </ul>
          <p>
            Para exercer esses direitos, o titular deverá entrar em contato pelo canal oficial disponibilizado na seção 17.
          </p>
        </section>

        <section id="transferencia">
          <h2>12. Transferência internacional</h2>
          <p>
            Fornecedores de tecnologia podem realizar operações de tratamento ou armazenamento fora do Brasil, somente quando isso efetivamente ocorrer ou puder ocorrer conforme os serviços utilizados.
          </p>
          <p>
            Eventuais transferências internacionais observarão os requisitos da LGPD e da regulamentação da ANPD.
          </p>
        </section>

        <section id="criancas">
          <h2>13. Dados de crianças e adolescentes</h2>
          <p>
            A plataforma adota cuidados no tratamento de dados de crianças e adolescentes. Se campanhas envolverem menores, a divulgação de imagens e informações deverá respeitar os direitos dos menores e contar com autorização válida do responsável legal quando necessária.
          </p>
          <p>
            A plataforma evita coletar informações sensíveis ou excessivas de crianças e adolescentes.
          </p>
        </section>

        <section id="marketing">
          <h2>14. Comunicações e marketing</h2>
          <p>
            A plataforma diferencia:
          </p>
          <ul>
            <li>Mensagens necessárias à confirmação e acompanhamento da doação;</li>
            <li>Mensagens administrativas e de segurança;</li>
            <li>Comunicados institucionais;</li>
            <li>Mensagens promocionais e de marketing.</li>
          </ul>
          <p>
            Dados de doadores não são utilizados para campanhas de marketing sem a base legal apropriada e mecanismos necessários para oposição ou cancelamento de inscrição. Consentimentos opcionais, especialmente marketing e cookies não essenciais, são separados das operações necessárias à doação.
          </p>
        </section>

        <section id="incidentes">
          <h2>15. Incidentes de segurança</h2>
          <p>
            A plataforma possui procedimentos para avaliar e tratar incidentes envolvendo dados pessoais. Quando aplicável, serão realizadas comunicações aos titulares e à ANPD, observando os requisitos e prazos regulamentares.
          </p>
        </section>

        <section id="alteracoes">
          <h2>16. Alterações da política</h2>
          <p>
            Esta política poderá ser atualizada para refletir alterações legais, tecnológicas ou operacionais. A versão mais recente será sempre apresentada nesta página, com indicação da data da última atualização.
          </p>
        </section>

        <section id="contato">
          <h2>17. Contato e solicitações LGPD</h2>
          <p>
            Para solicitação de acesso aos dados, correção, exclusão (quando cabível), revogação de consentimento, dúvidas sobre privacidade e reclamações relacionadas ao tratamento, entre em contato pelo canal oficial da plataforma:<br/>
            <strong>E-mail:</strong> [PREENCHER E-MAIL DE PRIVACIDADE]
          </p>
        </section>
      </LegalDocument>
      <Footer />
    </>
  );
}
