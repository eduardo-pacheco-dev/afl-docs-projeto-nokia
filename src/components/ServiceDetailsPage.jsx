import {
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Column,
  Grid,
  InlineNotification,
  Link,
  Loading,
  PageHeader,
  Tag,
  Tile,
} from '@carbon/react';
import {
  Calendar,
  Code,
  Document,
  Edit,
  Launch,
  Location,
  Map,
  TrashCan,
  UserMultiple,
} from '@carbon/icons-react';
import {
  CRITICIDADE_TAG_TYPE,
  STATUS_TAG_TYPE,
} from '../constants.js';
import { formatCoordinateDMS, formatDateTime } from '../utils.js';
import AttachmentsSection from './AttachmentsSection.jsx';
import ChecklistSection from './ChecklistSection.jsx';
import CommentsSection from './CommentsSection.jsx';
import RejectionsSection from './RejectionsSection.jsx';

function HeaderMetaItem({ label, value }) {
  return (
    <div className="details-header__meta-item">
      <span className="details-header__meta-label">{label}</span>
      <span className="details-header__meta-value" title={value || '—'}>
        {value || '—'}
      </span>
    </div>
  );
}

function DetailItem({ label, children, wide = false }) {
  return (
    <div
      className={`details-item${wide ? ' details-item--wide' : ''}`}
    >
      <dt>{label}</dt>
      <dd>{children || '—'}</dd>
    </div>
  );
}

function DetailsCard({ title, icon: Icon, children }) {
  return (
    <Tile className="details-card">
      <div className="details-card__header">
        {Icon && <Icon size={20} className="details-card__icon" />}
        <h2 className="details-card__title">{title}</h2>
      </div>
      {children}
    </Tile>
  );
}

/**
 * Página de detalhes de um serviço.
 */
export default function ServiceDetailsPage({
  service,
  loading,
  onEdit,
  onDelete,
  onServiceUpdated,
  onSchedule,
}) {
  const title = service ? service.nome : 'Detalhes do serviço';
  const latitude = service ? String(service.latitude || '').trim() : '';
  const longitude = service ? String(service.longitude || '').trim() : '';
  const hasCoordinates = Boolean(latitude && longitude);
  const mapQuery = `${latitude},${longitude}`;
  const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
    mapQuery
  )}&z=15&hl=pt-BR&output=embed`;
  const mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    mapQuery
  )}`;

  return (
    <>
      <PageHeader className="details-header">
        <PageHeader.BreadcrumbBar>
          <Breadcrumb
            aria-label="Navegação de detalhes"
            noTrailingSlash
          >
            <BreadcrumbItem href="#/servicos">Serviços</BreadcrumbItem>
            <BreadcrumbItem isCurrentPage>Detalhes</BreadcrumbItem>
          </Breadcrumb>
        </PageHeader.BreadcrumbBar>

        <PageHeader.Content
          title={title}
          pageActions={
            service ? (
              <div className="details-actions page-header-action">
                <Button
                  kind="primary"
                  renderIcon={Edit}
                  onClick={() => onEdit(service)}
                >
                  Editar serviço
                </Button>
                <Button
                  kind="tertiary"
                  renderIcon={Calendar}
                  onClick={() => onSchedule(service)}
                >
                  Cronograma
                </Button>
                <Button
                  kind="danger--tertiary"
                  renderIcon={TrashCan}
                  onClick={() => onDelete(service)}
                >
                  Excluir
                </Button>
              </div>
            ) : undefined
          }
        >
          <PageHeader.ContentText
            subtitle={
              service
                ? service.descricao || 'Sem descrição cadastrada.'
                : 'Consulte as informações completas do serviço.'
            }
          />
          {service && (
            <>
              <div className="details-tags">
                <Tag
                  type={STATUS_TAG_TYPE[service.status] || 'gray'}
                  size="md"
                >
                  {service.status}
                </Tag>
                <Tag
                  type={
                    CRITICIDADE_TAG_TYPE[service.criticidade] || 'outline'
                  }
                  size="md"
                >
                  {service.criticidade}
                </Tag>
                {service.projeto && (
                  <Tag type="outline" size="md">
                    Projeto: {service.projeto}
                  </Tag>
                )}
              </div>

              <div className="details-header__meta">
                <HeaderMetaItem
                  label="Categoria"
                  value={service.categoria}
                />
                <HeaderMetaItem label="Projeto" value={service.projeto} />
                <HeaderMetaItem
                  label="Detentora"
                  value={service.detentora}
                />
                <HeaderMetaItem
                  label="Última atualização"
                  value={formatDateTime(service.atualizadoEm)}
                />
              </div>
            </>
          )}
        </PageHeader.Content>
      </PageHeader>

      <Grid className="app-grid" withRowGap>
        {loading && !service ? (
          <Column sm={4} md={8} lg={16}>
            <div className="details-loading">
              <Loading
                description="Carregando serviço..."
                withOverlay={false}
              />
            </div>
          </Column>
        ) : !service ? (
          <Column sm={4} md={8} lg={16}>
            <Tile className="details-empty">
              <InlineNotification
                kind="error"
                lowContrast
                title="Serviço não encontrado"
                subtitle="O serviço pode ter sido removido ou o endereço está incorreto."
              />
              <Button
                kind="tertiary"
                onClick={() => {
                  window.location.hash = '#/servicos';
                }}
              >
                Voltar para serviços
              </Button>
            </Tile>
          </Column>
        ) : (
          <>
            <Column sm={4} md={8} lg={16}>
              <AttachmentsSection
                service={service}
                onUpdated={onServiceUpdated}
              />
            </Column>

            <Column sm={4} md={8} lg={10}>
              <div className="details-stack">
                <DetailsCard title="Sobre o serviço" icon={Document}>
                  <p className="details-description">
                    {service.descricao || 'Sem descrição cadastrada.'}
                  </p>
                </DetailsCard>

                <DetailsCard
                  title="Identificadores"
                  icon={Code}
                >
                  <dl className="details-list">
                    <DetailItem label="AFL Code">
                      {service.aflCode}
                    </DetailItem>
                    <DetailItem label="OC">
                      {service.oc}
                    </DetailItem>
                    <DetailItem label="OS FAM Entrega">
                      {service.osFamEntrega}
                    </DetailItem>
                    <DetailItem label="OS FAM Instalação">
                      {service.osFamInstalacao}
                    </DetailItem>
                    <DetailItem label="OS FAM Panorâmica">
                      {service.osFamPanoramica}
                    </DetailItem>
                  </dl>
                </DetailsCard>

                <DetailsCard
                  title="Site e detentora"
                  icon={Location}
                >
                  <dl className="details-list">
                    <DetailItem label="Site Id">
                      {service.siteId}
                    </DetailItem>
                    <DetailItem label="End Id">
                      {service.endId}
                    </DetailItem>
                    <DetailItem label="ID Detentora">
                      {service.idDetentora}
                    </DetailItem>
                    <DetailItem label="Detentora">
                      {service.detentora}
                    </DetailItem>
                  </dl>
                </DetailsCard>

                <DetailsCard title="Localização" icon={Map}>
                  {hasCoordinates ? (
                    <>
                      <div className="details-map">
                        <iframe
                          className="details-map__frame"
                          title={`Mapa do site ${service.nome}`}
                          src={mapEmbedUrl}
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                          allowFullScreen
                        />
                      </div>
                      <div className="details-map__footer">
                        <dl className="details-list">
                          <DetailItem label="Latitude">
                            <span className="details-coordinate">
                              <span>{latitude}</span>
                              <span className="details-coordinate__dms">
                                {formatCoordinateDMS(latitude, 'lat')}
                              </span>
                            </span>
                          </DetailItem>
                          <DetailItem label="Longitude">
                            <span className="details-coordinate">
                              <span>{longitude}</span>
                              <span className="details-coordinate__dms">
                                {formatCoordinateDMS(longitude, 'lng')}
                              </span>
                            </span>
                          </DetailItem>
                        </dl>
                        <Link
                          href={mapLink}
                          target="_blank"
                          rel="noreferrer"
                          renderIcon={Launch}
                        >
                          Abrir no Google Maps
                        </Link>
                      </div>
                    </>
                  ) : (
                    <p className="details-description">
                      Coordenadas não cadastradas. Edite o serviço para
                      informar a latitude e a longitude do site.
                    </p>
                  )}
                </DetailsCard>

                <RejectionsSection
                  service={service}
                  onUpdated={onServiceUpdated}
                />

                <CommentsSection
                  service={service}
                  onUpdated={onServiceUpdated}
                />
              </div>
            </Column>

            <Column sm={4} md={8} lg={6}>
              <div className="details-stack">
                <ChecklistSection
                  service={service}
                  onUpdated={onServiceUpdated}
                />

                <DetailsCard
                  title="Responsáveis"
                  icon={UserMultiple}
                >
                  <dl className="details-list details-list--single">
                    <DetailItem label="Responsável">
                      {service.responsavel}
                    </DetailItem>
                    <DetailItem label="Responsável técnico">
                      {service.responsavelTecnico}
                    </DetailItem>
                    <DetailItem label="Responsável analista">
                      {service.responsavelAnalista}
                    </DetailItem>
                  </dl>
                </DetailsCard>

                <DetailsCard title="Registro" icon={Calendar}>
                  <dl className="details-list details-list--single">
                    <DetailItem label="Criado em">
                      {formatDateTime(service.criadoEm)}
                    </DetailItem>
                    <DetailItem label="Atualizado em">
                      {formatDateTime(service.atualizadoEm)}
                    </DetailItem>
                  </dl>
                </DetailsCard>
              </div>
            </Column>
          </>
        )}
      </Grid>
    </>
  );
}
