import { ServiceDefinition } from '../types';

const verticalParamFields = [
  {
    id: 'cam_output_width',
    label: 'Ширина кадра (px)',
    type: 'number',
    defaultValue: 1080,
    min: 100,
    step: 10
  },
  {
    id: 'cam_output_height',
    label: 'Высота кадра (px)',
    type: 'number',
    defaultValue: 1920,
    min: 100,
    step: 10
  },
  {
    id: 'cam_target_head_height_ratio',
    label: 'Доля высоты головы',
    type: 'number',
    defaultValue: 0.35,
    step: 0.01,
    min: 0,
    max: 1
  },
  {
    id: 'cam_target_head_pos_x_ratio',
    label: 'Позиция X головы',
    type: 'number',
    defaultValue: 0.5,
    step: 0.01,
    min: 0,
    max: 1
  },
  {
    id: 'cam_target_head_pos_y_ratio',
    label: 'Позиция Y головы',
    type: 'number',
    defaultValue: 0.5,
    step: 0.01,
    min: 0,
    max: 1
  },
  {
    id: 'cam_smoothing_factor_pos',
    label: 'Сглаживание позиции',
    type: 'number',
    defaultValue: 0.05,
    step: 0.01,
    min: 0,
    max: 1
  },
  {
    id: 'cam_smoothing_factor_size',
    label: 'Сглаживание размера',
    type: 'number',
    defaultValue: 0.05,
    step: 0.01,
    min: 0,
    max: 1
  },
  {
    id: 'cam_comfort_zone_size_delta_r',
    label: 'Дельта размера комфортной зоны',
    type: 'number',
    defaultValue: 0.2,
    step: 0.01,
    min: 0,
    max: 1
  },
  {
    id: 'cam_comfort_zone_pos_x_delta_r',
    label: 'Сдвиг X комфортной зоны',
    type: 'number',
    defaultValue: 0.15,
    step: 0.01,
    min: 0,
    max: 1
  },
  {
    id: 'cam_comfort_zone_pos_y_delta_r',
    label: 'Сдвиг Y комфортной зоны',
    type: 'number',
    defaultValue: 0.2,
    step: 0.01,
    min: 0,
    max: 1
  },
  {
    id: 'cam_target_head_padding_ratio',
    label: 'Паддинг головы',
    type: 'number',
    defaultValue: 0.05,
    step: 0.01,
    min: 0,
    max: 1
  },
  {
    id: 'final_offset_x_pixels',
    label: 'Финальный сдвиг X (px)',
    type: 'number',
    defaultValue: 0,
    step: 1
  },
  {
    id: 'final_offset_y_pixels',
    label: 'Финальный сдвиг Y (px)',
    type: 'number',
    defaultValue: 0,
    step: 1
  }
] as const;

export const SERVICES: ServiceDefinition[] = [
  {
    id: 'kinorez',
    name: 'Kinorez API',
    description:
      'Основной сервис загрузки фрагментов YouTube и опциональной вертикальной обрезки.',
    baseUrlEnvKey: 'VITE_KINOREZ_API_URL',
    endpoints: [
      {
        id: 'fragment',
        name: 'Скачать фрагмент видео',
        description:
          'Скачивает часть YouTube-видео и при необходимости запускает вертикальную обрезку.',
        method: 'POST',
        path: '/api/fragment',
        requestKind: 'json',
        binaryResponse: true,
        fields: [
          {
            id: 'url',
            label: 'Ссылка на видео',
            type: 'string',
            placeholder: 'https://www.youtube.com/watch?v=...',
            required: true
          },
          {
            id: 'start_time',
            label: 'Начало фрагмента',
            type: 'string',
            placeholder: 'например, 00:00:00',
            defaultValue: '00:00:00'
          },
          {
            id: 'end_time',
            label: 'Конец фрагмента',
            type: 'string',
            placeholder: 'например, 00:00:15 или FULL',
            defaultValue: '00:00:10'
          },
          {
            id: 'vertical_crop',
            label: 'Включить вертикальную обрезку',
            type: 'boolean',
            defaultValue: false
          },
          {
            id: 'vertical_params',
            label: 'Параметры вертикальной камеры',
            type: 'group',
            dependsOn: {
              fieldId: 'vertical_crop',
              value: true
            },
            fields: verticalParamFields.map((param) => ({
              ...param,
              required: true
            }))
          }
        ]
      }
    ]
  },
  {
    id: 'vertical',
    name: 'Vertical Crop Service',
    description:
      'Сервис зеркальной вертикальной обрезки: проверка статуса и запуск обработки своих файлов.',
    baseUrlEnvKey: 'VITE_VERTICAL_CROP_SERVICE_URL',
    endpoints: [
      {
        id: 'healthz',
        name: 'Проверить доступность',
        description: 'Возвращает статус сервиса. Удобно для быстрой диагностики.',
        method: 'GET',
        path: '/healthz',
        requestKind: 'none'
      },
      {
        id: 'process',
        name: 'Обработать видео',
        description:
          'Загружает видео, выполняет вертикальную обрезку и возвращает готовый файл.',
        method: 'POST',
        path: '/process',
        requestKind: 'multipart',
        binaryResponse: true,
        fields: [
          {
            id: 'video',
            label: 'Видео для обработки',
            type: 'file',
            required: true,
            description: 'Поддерживаются форматы MP4/WEBM/MKV.'
          },
          {
            id: 'payload',
            label: 'Параметры вертикальной камеры',
            type: 'group',
            fields: verticalParamFields.map((param) => ({
              ...param,
              required: true
            }))
          }
        ]
      }
    ]
  }
];

