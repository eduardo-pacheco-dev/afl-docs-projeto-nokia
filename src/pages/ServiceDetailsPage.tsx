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
  Calendar,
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
import type { AppConfig, Service } from '../types';
import { buildBaseline } from '../domain/baseline';
import { normalizeChecklistItems } from '../domain/checklist';
import {
  formatCoordinateDMS,
  formatDateOnly,
  formatDateTime,
} from '../utils';
import DetailsCard from '../components/atoms/DetailsCard';
import DetailItem from '../components/atoms/DetailItem';
import MetaItem from '../components/atoms/MetaItem';
import ScreenLoader from '../components/atoms/ScreenLoader';
import StatusTag from '../components/atoms/StatusTag';
import CriticidadeTag from '../components/atoms/CriticidadeTag';
import AttachmentsSection from '../components/organisms/AttachmentsSection';
import BaselineList from '../components/molecules/BaselineList';
import ChecklistSection from '../components/organisms/ChecklistSection';
import CommentsSection from '../components/organisms/CommentsSection';
import EditableSection from '../components/organisms/EditableSection';
import RejectionsSection from '../components/organisms/RejectionsSection';

export interface ServiceDetailsPageProps {
  service: Service | null;
  loading: boolean;
  config: AppConfig;
  onEdit: (service: Service) => void;
  onDelete: (service: Service) => void;
  onServiceUpdated: (service: Service) => void;
}

/**
 * Página de detalhes de um serviço.
 */
export default function ServiceDetailsPage({
  service,
  loading,
  config,
  onEdit,
  onDelete,
  onServiceUpdated,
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
  const baseline = service
    ? buildBaseline(
        normalizeChecklistItems(service.checklist),
        service.dataInicioPlanejada || ''
      )
    : [];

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
                  label="Time de avaliação"
                  value={service.timeAvaliacao}
                />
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
            <Column sm={4} md={8} lg={10}>
              <div className="details-stack">
                <EditableSection
                  service={service}
                  title="Sobre o serviço"
                  icon={Document}
                  onUpdated={onServiceUpdated}
                  fields={[
                    {
                      name: 'descricao',
                      label: 'Descrição',
                      placeholder: 'Descreva o objetivo e o escopo do serviço.',
                      multiline: true,
                      rows: 4,
                      maxCount: 500,
                    },
                  ]}
                >
                  <p className="details-description">
                    {service.descricao || 'Sem descrição cadastrada.'}
                  </p>
                </EditableSection>

                <EditableSection
                  service={service}
                  title="Identificadores"
                  icon={Code}
                  onUpdated={onServiceUpdated}
                  fields={[
                    {
                      name: 'aflCode',
                      label: 'AFL Code',
                      placeholder: 'Ex.: AFL-001',
                      maxLength: 80,
                    },
                    {
                      name: 'oc',
                      label: 'OC',
                      placeholder: 'Ex.: OC-2026-001',
                      helperText: 'Deve ser única entre os serviços.',
                      maxLength: 80,
                    },
                    {
                      name: 'rom',
                      label: 'ROM',
                      placeholder: 'Ex.: ROM-001',
                      maxLength: 80,
                    },
                    {
                      name: 'osFamEntrega',
                      label: 'OS FAM Entrega',
                      placeholder: 'Ex.: OS-ENT-001',
                      maxLength: 80,
                    },
                    {
                      name: 'osFamInstalacao',
                      label: 'OS FAM Instalação',
                      placeholder: 'Ex.: OS-INST-001',
                      maxLength: 80,
                    },
                    {
                      name: 'osFamPanoramica',
                      label: 'OS FAM Panorâmica',
                      placeholder: 'Ex.: OS-PAN-001',
                      maxLength: 80,
                    },
                  ]}
                >
                  <dl className="details-list">
                    <DetailItem label="AFL Code">
                      {service.aflCode}
                    </DetailItem>
                    <DetailItem label="OC">{service.oc}</DetailItem>
                    <DetailItem label="ROM">{service.rom}</DetailItem>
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
                </EditableSection>

                <EditableSection
                  service={service}
                  title="Site e detentora"
                  icon={Location}
                  onUpdated={onServiceUpdated}
                  fields={[
                    {
                      name: 'siteId',
                      label: 'Site Id',
                      placeholder: 'Ex.: SITE-SP-001',
                      maxLength: 80,
                    },
                    {
                      name: 'endId',
                      label: 'End Id',
                      placeholder: 'Ex.: END-SP-1001',
                      maxLength: 80,
                    },
                    {
                      name: 'idDetentora',
                      label: 'ID Detentora',
                      placeholder: 'Ex.: DET-001',
                      maxLength: 80,
                    },
                    {
                      name: 'detentora',
                      label: 'Detentora',
                      placeholder: 'Ex.: Nokia',
                      maxLength: 120,
                    },
                  ]}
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
                </EditableSection>

                <EditableSection
                  service={service}
                  title="Localização"
                  icon={Map}
                  onUpdated={onServiceUpdated}
                  fields={[
                    {
                      name: 'latitude',
                      label: 'Latitude',
                      placeholder: `Ex.: -23.5505 ou 23°33'01.8"S`,
                      maxLength: 40,
                      helperText:
                        'Aceita decimal ou graus. Entre -90 e 90.',
                    },
                    {
                      name: 'longitude',
                      label: 'Longitude',
                      placeholder: `Ex.: -46.6333 ou 46°38'00.0"W`,
                      maxLength: 40,
                      helperText:
                        'Aceita decimal ou graus. Entre -180 e 180.',
                    },
                  ]}
                >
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
                </EditableSection>

                <EditableSection
                  service={service}
                  title="Planejamento"
                  icon={Calendar}
                  onUpdated={onServiceUpdated}
                  fields={[
                    {
                      name: 'dataInicioPlanejada',
                      label: 'Data planejada de início',
                      type: 'date',
                      helperText:
                        'A baseline é calculada em dias úteis a partir desta data, usando o SLA de cada tarefa do checklist.',
                    },
                  ]}
                >
                  {service.dataInicioPlanejada ? (
                    <>
                      <p className="planning-start">
                        Início planejado:{' '}
                        <strong>
                          {formatDateOnly(service.dataInicioPlanejada)}
                        </strong>
                      </p>
                      {baseline.length > 0 ? (
                        <BaselineList tasks={baseline} />
                      ) : (
                        <p className="details-description">
                          Nenhuma tarefa no checklist para planejar.
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="details-description">
                      Defina a data planejada de início para gerar a baseline
                      do checklist.
                    </p>
                  )}
                </EditableSection>

                <AttachmentsSection
                  service={service}
                  onUpdated={onServiceUpdated}
                />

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

                <EditableSection
                  service={service}
                  title="Responsáveis"
                  icon={UserMultiple}
                  onUpdated={onServiceUpdated}
                  fields={[
                    {
                      name: 'responsavel',
                      label: 'Responsável',
                      placeholder: 'Selecione ou digite um responsável',
                      maxLength: 120,
                      options: config.responsaveis || [],
                    },
                    {
                      name: 'responsavelTecnico',
                      label: 'Responsável técnico',
                      placeholder: 'Selecione ou digite um responsável',
                      maxLength: 120,
                      options: config.responsaveisTecnicos || [],
                    },
                    {
                      name: 'responsavelAnalista',
                      label: 'Responsável analista',
                      placeholder: 'Selecione ou digite um responsável',
                      maxLength: 120,
                      options: config.responsaveisAnalistas || [],
                    },
                  ]}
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
                </EditableSection>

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
