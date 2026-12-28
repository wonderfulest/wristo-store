import type { UserBaseVO } from "./user.js";

export interface CategoryVO {
  id: number
  name: string
  slug: string
  sort?: number | null
  isActive?: number | null
}

export interface HeroFile {
  id: number
  name: string
  url: string
  previewUrl: string | null
  provider: string
}

export interface PaymentVO {
  paddleProductId: string
  paddlePriceId: string
}

export interface ProductImageVO {
  id: number
  productId: number
  imageId: number
  type: string
  sortOrder: number
  altText?: string | null
  imageUrl?: string | null
  previewUrl?: string | null
  downloadUrl?: string | null
  width?: number | null
  height?: number | null
  fileName?: string | null
  isActive: number
  image?: {
    id: number
    name?: string | null
    url?: string | null
  } | null
}

export interface ProductShareImagePublicVO {
  id: number
  sortOrder: number | null
  altText: string | null
  imageUrl: string
  previewUrl?: string | null
  downloadUrl?: string | null
  type?: string
  width?: number | null
  height?: number | null
}
export type ProductShareImageVO = ProductImageVO

export interface GarminDeviceBaseVO {
  id: number
  deviceId: string
  displayName: string
  imageUrl: string | null
}

export interface ProductBaseVO {
  gameKey?: string | null
  appLanguage?: string | null
  appId: number
  name: string
  names?: Record<string, string> | null
  price: number
  designId: string
  rawImageUrl?: string | null
  previewImageUrl?: string | null
  productImages?: ProductImageVO[] | null
  garminImageUrl: string
  garminStoreUrl: string
  heroFile: HeroFile | null
  fallbackImageUrl?: string | null
  download?: number | null
  createdAt?: string | null
  categories?: CategoryVO[] | null
  score?: number | null
  averageRating?: number | null
  ratingCount?: number | null
}

export interface ProductTagVO {
  id: number
  name: string
  nameZh?: string | null
  slug: string
  status: number
  sort?: number
}

export interface ProductVO {
  publiclyVisible?: boolean
  gameKey?: string | null
  ownerId?: number | null
  appLanguage?: string | null
  bannerImageUrl?: string | null
  tags?: ProductTagVO[] | null
  appId: number
  designId: string
  userId: number
  user?: UserBaseVO | null
  name: string
  names?: Record<string, string> | null
  description: string
  descriptions?: Record<string, string> | null
  price: number
  rawImageUrl?: string | null
  previewImageUrl?: string | null
  productImages?: ProductImageVO[] | null
  garminImageUrl: string
  garminStoreUrl: string
  garminAppUuid: string
  trialLasts: number
  createdAt: string
  updatedAt: string
  isActive: number
  isDeleted: number
  download: number
  purchase: number
  heroFile: HeroFile | null
  backgroundFile: string | null
  categories: any
  storeVisibility?: 'VISIBLE' | 'HIDDEN' | string
  storeWeight?: number
  storeVisibilityReason?: string | null
  lastGoLive?: string | null
  score?: number | null
  averageRating?: number | null
  ratingCount?: number | null
  myRating?: number | null
  myComment?: string | null
  packageStatus: number
  payment: PaymentVO
  devices?: GarminDeviceBaseVO[]
  configJson?: RuntimeDesignConfig | null
  fallbackImageUrl?: string | null
}

export interface ProductStoreMetricsVO {
  appId: number
  download?: number | null
  purchase?: number | null
  score?: number | null
  createdAt?: string | null
  lastGoLive?: string | null
  storeVisibility?: 'VISIBLE' | 'HIDDEN' | string
  storeWeight?: number | null
  storeVisibilityReason?: string | null
  designIsTemplate?: number | null
  categories?: CategoryVO[]
  designer?: UserBaseVO | null
}

export interface ProductRatingStatsVO {
  appId: number
  averageRating?: number | null
  ratingCount?: number | null
  myRating?: number | null
  myComment?: string | null
}

export interface ProductReviewVO {
  id: number
  productId: number
  appId: number
  userId: number
  rating: number
  comment?: string | null
  adminReply?: string | null
  replyUserId?: number | null
  repliedAt?: string | null
  createdAt?: string | null
  updatedAt?: string | null
  userName?: string | null
  userNickname?: string | null
  userAvatar?: string | null
  userEmail?: string | null
  replyUserName?: string | null
  replyUserNickname?: string | null
}

export interface RuntimeDesignConfig {
  version?: string
  properties?: Record<string, any>
  designId?: string
  name?: string
  textCase?: number
  labelLengthType?: number
  showUnit?: boolean
  elements?: RuntimeDesignElement[]
  orderIds?: string[]
  [key: string]: any
}

export interface RuntimeDesignElement {
  id?: string | number
  eleType?: string
  type?: string
  left?: number
  top?: number
  width?: number
  height?: number
  radius?: number
  rx?: number
  ry?: number
  x1?: number
  y1?: number
  x2?: number
  y2?: number
  originX?: string
  originY?: string
  fill?: string
  stroke?: string
  strokeWidth?: number
  fontSize?: number
  fontFamily?: string
  fontWeight?: string | number
  angle?: number
  opacity?: number
  text?: string
  label?: string
  value?: string | number
  textTemplate?: string
  dataProperty?: string
  goalProperty?: string
  textProperty?: string
  metricSymbol?: string
  imageUrl?: string
  url?: string
  src?: string
  points?: Array<{ x: number; y: number }>
  [key: string]: any
}

export interface ProductPreviewConfigVO {
  appId: number
  designId: string
  name: string
  configJson: RuntimeDesignConfig | null
  fallbackImageUrl?: string | null
}

export interface DesignFontFileVO {
  id: number
  name: string
  url: string
  previewUrl?: string | null
  provider?: string
}

export interface DesignFontVO {
  id: number
  fullName?: string
  postscriptName?: string
  slug: string
  family?: string
  subfamily?: string
  type?: string
  status?: string
  ttf?: number
  ttfFile?: DesignFontFileVO | null
}

export interface Bundle {
  bundleId: number
  userId: number
  paddleProductId: string
  paddlePriceId: string
  bundleName: string
  bundleDesc: string
  bundleType?: 'account' | 'custom' | 'global' | string
  price: number
  isActive: number
  createdAt: string
  updatedAt: string
  appCount: number
  appTotalPrice: number
  products: ProductBaseVO[]
  user?: UserBaseVO
}

export interface BundleItem {
  bundleId: number;
  userId: number;
  paddleProductId: string;
  paddlePriceId: string;
  bundleName: string;
  bundleDesc: string;
  price: number;
  isActive: number;
  createdAt: string;
  updatedAt: string;
  products: ProductVO[];
}

export interface ImageFormatVO {
  url: string
  width?: number
  height?: number
}

export interface ImageVO {
  id: number
  documentId?: string
  name?: string
  alternativeText?: string
  caption?: string
  width?: number
  height?: number
  formats?: Record<string, ImageFormatVO>
  url: string
  previewUrl?: string | null
  provider?: string
  folderPath?: string
  usageType?: string
  createdAt?: string
  updatedAt?: string
  publishedAt?: string
  locale?: string
}

export interface Series {
  recommended?: boolean
  tagSlug?: string
  id: number
  name: string
  slug: string
  heroId?: number | null
  bannerId?: number | null
  sort?: number | null
  isActive?: number | null
  hero?: ImageVO | null
  banner?: ImageVO | null
  image?: string | null
  representativeProduct?: ProductBaseVO | null
  appCount?: number | null
}

// Top sales summary for apps
export interface AppSalesSummaryVO {
  appId: number
  salesCount: number
  totalAmount: number
  bundleTriggerCount: number
  app: ProductBaseVO | null
}

// Optional query for sales range / filters
export interface SalesQueryDTO {
  startDate?: string
  endDate?: string
  appId?: number
  topN?: number
}
