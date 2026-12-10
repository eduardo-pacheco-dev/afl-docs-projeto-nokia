import {
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Column,
  Grid,
  InlineNotification,
  Link,
  PageHeader,
  Tag,
  Tile,
} from '@carbon/react';
import {
  Code,
  Document,
  Edit,
  Launch,
  Location,
  Map,
  Roadmap,
  TrashCan,
  UserMultiple,
} from '@carbon/icons-react';
import type { Service } from '../types';
import { formatCoordinateDMS, formatDateTime } from '../utils';
import DetailsCard from '../components/atoms/DetailsCard';
import DetailItem from '../components/atoms/DetailItem';
import MetaItem from '../components/atoms/MetaItem';
import ScreenLoader from '../components/atoms/ScreenLoader';
import StatusTag from '../components/atoms/StatusTag';
import CriticidadeTag from '../components/atoms/CriticidadeTag';
import AttachmentsSection from '../components/organisms/AttachmentsSection';
import ChecklistSection from '../components/organisms/ChecklistSection';
import CommentsSection from '../components/organisms/CommentsSection';
import RejectionsSection from '../components/organisms/RejectionsSection';

export interface ServiceDetailsPageProps {
  service: Service | null;
  loading: boolean;
  onEdit: (service: Service) => void;
  onDelete: (service: Service) => void;
  onServiceUpdated: (service: Service) => void;
  onSchedule: (service: Service) => void;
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
}: ServiceDetailsPageProps) {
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
                  renderIcon={Roadmap}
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
                <StatusTag status={service.status} />
                <CriticidadeTag criticidade={service.criticidade} />
                {service.projeto && (
                  <Tag type="outline" size="md">
                    Projeto: {service.projeto}
                  </Tag>
                )}
              </div>

              <div className="details-header__meta">
                <MetaItem
                  label="Categoria"
                  value={service.categoria}
                />
                <MetaItem label="Projeto" value={service.projeto} />
                <MetaItem
                  label="Detentora"
                  value={service.detentora}
                />
                <MetaItem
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
            <ScreenLoader description="Carregando serviço..." />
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

                <DetailsCard title="Identificadores" icon={Code}>
                  <dl className="details-list">
                    <DetailItem label="AFL Code">
                      {service.aflCode}
                    </DetailItem>
                    <DetailItem label="OC">{service.oc}</DetailItem>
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

                <DetailsCard title="Site e detentora" icon={Location}>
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

                <DetailsCard title="Registro" icon={Roadmap}>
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
