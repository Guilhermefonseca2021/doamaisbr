import type { Metadata } from "next";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { LegalDocument } from "@/components/legal/document-layout";

export const metadata: Metadata = { title: "Termos de Uso" };

const sections = [
  { id: "apresentacao", title: "1. Apresentação e identificação" },
  { id: "aceitacao", title: "2. Aceitação dos termos" },
  { id: "definicoes", title: "3. Definições" },
  { id: "finalidade", title: "4. Finalidade da plataforma" },
  { id: "cadastro", title: "5. Cadastro e informações dos usuários" },
  { id: "campanhas", title: "6. Regras das campanhas" },
  { id: "doacoes", title: "7. Regras para realização de doações" },
  { id: "pagamentos", title: "8. Pagamentos e processadores financeiros" },
  { id: "destinacao", title: "9. Destinação dos recursos" },
  { id: "cancelamentos", title: "10. Cancelamentos, estornos e reembolsos" },
  { id: "transparencia", title: "11. Transparência e prestação de informações" },
  { id: "condutas", title: "12. Condutas proibidas" },
  { id: "suspensao", title: "13. Suspensão e encerramento" },
  { id: "propriedade", title: "14. Propriedade intelectual" },
  { id: "seguranca", title: "15. Segurança e disponibilidade" },
  { id: "limitacao", title: "16. Limitação de responsabilidade" },
  { id: "dados", title: "17. Proteção de dados pessoais" },
  { id: "alteracoes", title: "18. Alterações dos termos" },
  { id: "legislacao", title: "19. Legislação aplicável e foro" },
  { id: "atendimento", title: "20. Atendimento" },
];

export default function TermsPage() {
  return (
    <>
      <Header />
      <LegalDocument
        title="Termos de Uso"
        subtitle="Movidos pela Fé — Plataforma de Doações"
        sections={sections}
        lastUpdated="04 de dezembro de 2026"
      >
        <section id="apresentacao">
          <h2>1. Apresentação e identificação</h2>
          <p>
            Estes Termos de Uso regulam o acesso e a utilização da plataforma <strong>“Movidos pela Fé”</strong>, um ambiente digital destinado a conectar pessoas interessadas em realizar doações a campanhas de arrecadação publicadas na plataforma.
          </p>
          <p>
            A entidade responsável pela operação da plataforma é:<br/>
            <strong>Razão social:</strong> [PREENCHER RAZÃO SOCIAL]<br/>
            <strong>CNPJ:</strong> [PREENCHER CNPJ]<br/>
            <strong>Endereço:</strong> [PREENCHER ENDEREÇO]<br/>
            <strong>E-mail de atendimento:</strong> [PREENCHER E-MAIL]<br/>
            <strong>URL do site:</strong> [PREENCHER URL]
          </p>
          <p>
            A plataforma funciona como intermediadora de doações: os recursos são recebidos diretamente pelo intermediador de pagamentos contratado pelo proprietário do projeto (conforme descrito na seção 8). A plataforma não custodiará, receberá ou movimentará dinheiro em nome de terceiros.
          </p>
        </section>

        <section id="aceitacao">
          <h2>2. Aceitação dos termos</h2>
          <p>
            Ao acessar ou utilizar a plataforma, o usuário declara ter lido, compreendido e aceito integralmente estes Termos de Uso, bem como a Política de Privacidade. Caso não concorde com qualquer disposição, deverá abster-se de utilizar a plataforma.
          </p>
          <p>
            A utilização da plataforma, incluindo a realização de doações e a navegação pelas campanhas, implica a aceitação das condições aplicáveis, respeitados os direitos legais dos usuários, incluindo os previstos no Código de Defesa do Consumidor e na Lei Geral de Proteção de Dados (LGPD).
          </p>
        </section>

        <section id="definicoes">
          <h2>3. Definições</h2>
          <ul>
            <li><strong>Plataforma:</strong> o site Movidos pela Fé, incluindo todas as páginas, funcionalidades e recursos disponibilizados.</li>
            <li><strong>Usuário:</strong> qualquer pessoa que acesse ou utilize a plataforma.</li>
            <li><strong>Doador:</strong> o usuário que realiza uma doação para uma campanha.</li>
            <li><strong>Beneficiário:</strong> a entidade ou causa indicada como destinatária dos recursos de uma campanha.</li>
            <li><strong>Campanha:</strong> a publicação de uma causa ou projeto na plataforma, com meta financeira, descrição e imagens.</li>
            <li><strong>Doação:</strong> o valor voluntariamente doado por um doador a uma campanha, processado por intermediador de pagamentos.</li>
            <li><strong>Administrador:</strong> o perfil cadastrado na plataforma com permissão para gerenciar campanhas, artigos e visualizar doações.</li>
            <li><strong>Processador de pagamento:</strong> o intermediador de pagamentos contratado pelo proprietário do projeto (atualmente o Asaas, quando integrado e habilitado), responsável pelo processamento dos pagamentos via Pix e cartão de crédito.</li>
          </ul>
        </section>

        <section id="finalidade">
          <h2>4. Finalidade da plataforma</h2>
          <p>
            A plataforma disponibiliza campanhas e meios digitais para facilitar a realização de doações por parte de usuários interessados em apoiar causas.
          </p>
          <p>
            Os pagamentos são processados por terceiro intermediador de pagamentos (Asaas), que recebe diretamente os recursos do doador e os repassa ao beneficiário da campanha, conforme suas próprias regras. A plataforma não recebe, custodia ou movimenta dinheiro em nome de terceiros.
          </p>
          <p>
            A plataforma não se declara, por si só, como instituição beneficente, ONG, associação ou entidade sem fins lucrativos, salvo comprovação formal em contrário.
          </p>
        </section>

        <section id="cadastro">
          <h2>5. Cadastro e informações dos usuários</h2>
          <p>
            O usuário deverá fornecer informações verdadeiras, atualizadas e completas ao realizar uma doação ou ao acessar funcionalidades que exijam identificação.
          </p>
          <p>
            É proibido:
          </p>
            <ul>
              <li>Informar identidade falsa;</li>
              <li>Usar dados de terceiros sem autorização;</li>
              <li>Praticar fraudes;</li>
              <li>Tentar manipular campanhas ou valores arrecadados;</li>
              <li>Utilizar a plataforma para atividades ilícitas.</li>
            </ul>
        </section>

        <section id="campanhas">
          <h2>6. Regras das campanhas</h2>
          <ul>
            <li>As informações das campanhas devem ser verdadeiras e atualizadas.</li>
            <li>Imagens e textos utilizados nas campanhas devem possuir autorização de utilização por parte de seus titulares.</li>
            <li>O responsável pela campanha deve ter legitimidade para divulgar a causa.</li>
            <li>É proibida a divulgação de campanhas fraudulentas.</li>
            <li>A plataforma poderá solicitar documentos comprobatórios a qualquer momento.</li>
            <li>Campanhas suspeitas poderão ser temporariamente suspensas para análise.</li>
          </ul>
        </section>

        <section id="doacoes">
          <h2>7. Regras para realização de doações</h2>
          <ul>
            <li>A doação é de caráter voluntário.</li>
            <li>O doador poderá escolher entre os valores sugeridos ou informar outro valor, dentro dos limites configurados pela campanha.</li>
            <li>O doador deve conferir todos os dados (nome, e-mail, valor e método de pagamento) antes de confirmar a doação.</li>
            <li>Os meios de pagamento disponíveis são Pix e cartão de crédito, conforme disponibilidade do intermediador de pagamentos.</li>
            <li>A confirmação da doação ocorre conforme retorno do processador de pagamento, não apenas pelo retorno visual do navegador.</li>
            <li>Comprovante de doação será emitido quando disponível pelo intermediador de pagamentos.</li>
            <li>A plataforma não pode garantir a aprovação de todas as transações, pois depende de validações do provedor de pagamento.</li>
          </ul>
        </section>

        <section id="pagamentos">
          <h2>8. Pagamentos e processadores financeiros</h2>
          <p>
            A plataforma utiliza integração com o Asaas como intermediador de pagamentos, quando disponível e efetivamente habilitada.
          </p>
          <ul>
            <li>Os pagamentos podem ser realizados por Pix e cartão de crédito, conforme disponibilidade.</li>
            <li>O processamento segue as regras do provedor de pagamento.</li>
            <li>A aprovação depende das validações financeiras e antifraude do provedor.</li>
            <li>Dados completos de cartão não são armazenados diretamente pela plataforma.</li>
            <li>A confirmação financeira deve ser baseada em comunicação confiável do provedor, não apenas no retorno visual do navegador.</li>
            <li>Eventuais taxas devem ser informadas quando aplicáveis.</li>
            <li>A plataforma não pode garantir disponibilidade ininterrupta de serviços de terceiros.</li>
          </ul>
        </section>

        <section id="destinacao">
          <h2>9. Destinação dos recursos</h2>
          <p>
            Os recursos das doações são recebidos diretamente pelo intermediador de pagamentos pertencente ao proprietário do projeto. A plataforma não custodiará, receberá ou movimentará dinheiro em nome de terceiros.
          </p>
          <p>
            Não se promete repasse integral, prazo de transferência ou destinação específica sem que isso corresponda ao funcionamento real da operação. Cada campanha poderá indicar seu beneficiário, e a destinação dos recursos será identificada conforme a campanha selecionada pelo doador.
          </p>
        </section>

        <section id="cancelamentos">
          <h2>10. Cancelamentos, estornos e reembolsos</h2>
          <p>
            Solicitações de cancelamento, contestação e reembolso serão analisadas conforme:
          </p>
            <ul>
              <li>A legislação aplicável;</li>
              <li>O meio de pagamento utilizado;</li>
              <li>O estágio de processamento da transação;</li>
              <li>As regras do provedor financeiro;</li>
              <li>A existência de indícios de fraude ou erro.</li>
            </ul>
          <p>
            Esta página não estabelece renúncia genérica a direitos legais do doador. Cada caso será avaliado individualmente.
          </p>
        </section>

        <section id="transparencia">
          <h2>11. Transparência e prestação de informações</h2>
          <p>
            A plataforma divulga informações sobre campanhas, valores arrecadados e atualizações de forma clara e acessível.
          </p>
          <p>
            Valores pendentes ou pagamentos não confirmados não serão apresentados como doações efetivamente recebidas. Somente doações confirmadas pelo intermediador de pagamentos são contabilizadas como arrecadadas.
          </p>
        </section>

        <section id="condutas">
          <h2>12. Condutas proibidas</h2>
          <ul>
            <li>Fraudes financeiras;</li>
            <li>Lavagem de dinheiro;</li>
            <li>Falsidade ideológica;</li>
            <li>Campanhas enganosas;</li>
            <li>Uso indevido de imagens;</li>
            <li>Ataques cibernéticos;</li>
            <li>Tentativas de acesso não autorizado;</li>
            <li>Manipulação de pagamentos;</li>
            <li>Uso automatizado abusivo;</li>
            <li>Conteúdos ilegais ou discriminatórios.</li>
          </ul>
        </section>

        <section id="suspensao">
          <h2>13. Suspensão e encerramento</h2>
          <p>
            Uma conta, campanha ou funcionalidade poderá ser suspensa ou removida nas seguintes situações:
          </p>
            <ul>
              <li>Suspeitas fundamentadas de fraude;</li>
              <li>Determinações legais ou judiciais;</li>
              <li>Violações destes Termos de Uso;</li>
              <li>Atividades que coloquem em risco a segurança da plataforma ou de seus usuários.</li>
            </ul>
          <p>
            Quando possível, será feita comunicação ao usuário, e registros necessários serão preservados conforme obrigações legais.
          </p>
        </section>

        <section id="propriedade">
          <h2>14. Propriedade intelectual</h2>
          <p>
            A marca, identidade visual, layout, textos institucionais, códigos e demais elementos pertencentes à plataforma são protegidos por direitos de propriedade intelectual.
          </p>
          <p>
            O conteúdo enviado por usuários (imagens, textos de campanhas, etc.) permanece sujeito aos direitos de seus respectivos titulares, mediante autorização de uso necessária à divulgação da campanha na plataforma.
          </p>
        </section>

        <section id="seguranca">
          <h2>15. Segurança e disponibilidade</h2>
          <p>
            São adotadas medidas razoáveis de segurança para proteger a plataforma e os dados dos usuários. No entanto, não existe garantia de disponibilidade absoluta ou imunidade contra todos os riscos digitais.
          </p>
        </section>

        <section id="limitacao">
          <h2>16. Limitação de responsabilidade</h2>
          <p>
            A responsabilidade da plataforma é delimitada de acordo com seu papel efetivo na operação como intermediadora de doações, não custodiante de recursos financeiros.
          </p>
          <p>
            Não são excluídas responsabilidades legalmente impostas, direitos do consumidor ou obrigações relacionadas à proteção de dados pessoais.
          </p>
        </section>

        <section id="dados">
          <h2>17. Proteção de dados pessoais</h2>
          <p>
            O tratamento de dados pessoais é regulamentado pela Política de Privacidade da plataforma, em conformidade com a Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018).
          </p>
        </section>

        <section id="alteracoes">
          <h2>18. Alterações dos termos</h2>
          <p>
            Estes Termos de Uso poderão ser atualizados para refletir alterações legais, tecnológicas ou operacionais. A versão revisada será publicada nesta página com indicação da data de atualização.
          </p>
        </section>

        <section id="legislacao">
          <h2>19. Legislação aplicável e foro</h2>
          <p>
            Estes termos são regidos pelas leis da República Federativa do Brasil. Fica eleito o foro do domicílio do consumidor para dirimir qualquer dúvida decorrente destes termos, nos termos da legislação de proteção do consumidor.
          </p>
        </section>

        <section id="atendimento">
          <h2>20. Atendimento</h2>
          <p>
            Para dúvidas, reclamações e solicitações, entre em contato pelos canais oficiais da plataforma:<br/>
            <strong>E-mail:</strong> [PREENCHER E-MAIL DE ATENDIMENTO]<br/>
            <strong>Site:</strong> [PREENCHER URL]
          </p>
        </section>
      </LegalDocument>
      <Footer />
    </>
  );
}
