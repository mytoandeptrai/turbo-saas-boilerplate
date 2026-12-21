'use client'

import { Button } from '@workspace/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@workspace/ui/components/dialog'
import { Input } from '@workspace/ui/components/input'
import { Textarea } from '@workspace/ui/components/textarea'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { toast } from 'sonner'

import { FormField, NativeSelect } from '@/components/ui-kit'
import { api, errorMessage, invalidate } from '@/lib/api'
import { toInputAmount } from '@/lib/format'

import type { Schemas } from '@/lib/api'

type Product = Schemas['ManagedProductDto']
type ProductType = Product['productType']
type Source = 'A' | 'B' | 'C'

const AMOUNT_PATTERN = String.raw`\d+(\.\d{1,6})?`

interface FormState {
  slug: string
  productType: ProductType
  name: string
  description: string
  category: string
  price: string
  imageUrl: string
  stock: string
  credits: string
  source: Source
  upstreamUrl: string
  providerName: string
  sharePercent: string
  cost: string
  cacheTtl: string
  status: 'active' | 'draft'
}

function initialState(product: Product | null): FormState {
  return {
    slug: product?.slug ?? '',
    productType: product?.productType ?? 'ecommerce',
    name: product?.name ?? '',
    description: product?.description ?? '',
    category: product?.category ?? '',
    price: product ? toInputAmount(product.price) : '',
    imageUrl: product?.imageUrl ?? '',
    stock: product?.stock?.toString() ?? '',
    credits: product?.credits?.toString() ?? '',
    source: product?.source ?? 'A',
    upstreamUrl: product?.apiSource?.upstreamUrl ?? '',
    providerName: product?.apiSource?.providerName ?? '',
    sharePercent:
      product?.apiSource?.shareBps === null || product?.apiSource?.shareBps === undefined
        ? ''
        : String(product.apiSource.shareBps / 100),
    cost: product?.apiSource ? toInputAmount(product.apiSource.unitCost) : '',
    cacheTtl: product?.apiSource?.cacheTtl.toString() ?? '60',
    status: product?.status === 'draft' ? 'draft' : 'active',
  }
}

const optionalInt = (value: string) => (value.trim() === '' ? undefined : Number(value))
const optionalText = (value: string) => value.trim() || undefined

/** Create (product = null) or edit a product. Type, id and data source are fixed after creation. */
export function ProductFormDialog({
  business,
  product,
  onClose,
}: Readonly<{ business: Schemas['BusinessDto']; product: Product | null; onClose: () => void }>) {
  const t = useTranslations('seller.products.form')
  const [form, setForm] = useState(() => initialState(product))
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }))

  const providers = api.useQuery(
    'get',
    '/api/marketplace/seller/businesses/{businessId}/providers',
    { params: { path: { businessId: business.id } } },
    { enabled: business.isCompany },
  )
  const create = api.useMutation('post', '/api/marketplace/seller/businesses/{businessId}/products')
  const update = api.useMutation('patch', '/api/marketplace/seller/products/{productId}')
  const pending = create.isPending || update.isPending

  const fieldsOf = (state: FormState) => {
    const isApi = state.productType === 'api'
    return {
      name: state.name,
      description: state.description,
      category: optionalText(state.category),
      price: state.price,
      imageUrl: optionalText(state.imageUrl),
      stock: state.productType === 'ecommerce' ? optionalInt(state.stock) : undefined,
      credits: state.productType === 'ecommerce' ? undefined : optionalInt(state.credits),
      upstreamUrl: isApi ? optionalText(state.upstreamUrl) : undefined,
      cacheTtl: isApi ? optionalInt(state.cacheTtl) : undefined,
      cost: isApi && state.source !== 'C' ? optionalText(state.cost) : undefined,
      shareBps:
        isApi && state.source === 'C' && state.sharePercent.trim() !== ''
          ? Math.round(Number(state.sharePercent) * 100)
          : undefined,
    }
  }
  const isApi = form.productType === 'api'
  const sharedFields = fieldsOf(form)

  const handlers = {
    onSuccess: () => {
      toast.success(t('saved'))
      void invalidate('/api/marketplace/seller', '/api/marketplace/products')
      onClose()
    },
    onError: (error: unknown) => toast.error(errorMessage(error)),
  }

  const submit = () => {
    if (product) {
      const initial = fieldsOf(initialState(product))
      update.mutate(
        {
          params: { path: { productId: product.id } },
          body: {
            // Send only what the seller changed, so an edit never overwrites stock sold meanwhile
            ...Object.fromEntries(
              Object.entries(sharedFields).filter(
                ([key, value]) => value !== (initial as Record<string, unknown>)[key],
              ),
            ),
            // A product hidden by an admin keeps that status; only the admin can restore it
            status: product.status === 'hidden' ? undefined : form.status,
          },
        },
        handlers,
      )
      return
    }
    create.mutate(
      {
        params: { path: { businessId: business.id } },
        body: {
          ...sharedFields,
          slug: form.slug,
          productType: form.productType,
          source: isApi ? form.source : undefined,
          providerName: isApi && form.source !== 'A' ? optionalText(form.providerName) : undefined,
        },
      },
      handlers,
    )
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{product ? t('editTitle') : t('createTitle')}</DialogTitle>
          <DialogDescription>{t('payToHint')}</DialogDescription>
        </DialogHeader>
        <form
          id="product-form"
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          <FormField label={t('type')} htmlFor="pf-type">
            <NativeSelect
              id="pf-type"
              value={form.productType}
              disabled={Boolean(product)}
              onChange={(event) => set('productType', event.target.value as ProductType)}
            >
              <option value="ecommerce">{t('typeOption.ecommerce')}</option>
              <option value="api">{t('typeOption.api')}</option>
              <option value="prepaid_package">{t('typeOption.prepaid_package')}</option>
            </NativeSelect>
          </FormField>
          <FormField label={t('slug')} htmlFor="pf-slug" hint={t('slugHint')}>
            <Input
              id="pf-slug"
              required
              disabled={Boolean(product)}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              maxLength={64}
              value={form.slug}
              onChange={(event) => set('slug', event.target.value)}
            />
          </FormField>
          <FormField label={t('name')} htmlFor="pf-name">
            <Input
              id="pf-name"
              required
              maxLength={120}
              value={form.name}
              onChange={(event) => set('name', event.target.value)}
            />
          </FormField>
          <FormField label={t('category')} htmlFor="pf-category">
            <Input
              id="pf-category"
              maxLength={60}
              value={form.category}
              onChange={(event) => set('category', event.target.value)}
            />
          </FormField>
          <FormField label={t('description')} htmlFor="pf-description" className="sm:col-span-2">
            <Textarea
              id="pf-description"
              maxLength={2000}
              value={form.description}
              onChange={(event) => set('description', event.target.value)}
            />
          </FormField>
          <FormField
            label={isApi ? t('pricePerCall') : t('price')}
            htmlFor="pf-price"
            hint={t('priceHint')}
          >
            <Input
              id="pf-price"
              required
              inputMode="decimal"
              pattern={AMOUNT_PATTERN}
              value={form.price}
              onChange={(event) => set('price', event.target.value)}
            />
          </FormField>

          {form.productType === 'ecommerce' ? (
            <>
              <FormField label={t('stock')} htmlFor="pf-stock">
                <Input
                  id="pf-stock"
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={form.stock}
                  onChange={(event) => set('stock', event.target.value)}
                />
              </FormField>
              <FormField label={t('imageUrl')} htmlFor="pf-image" className="sm:col-span-2">
                <Input
                  id="pf-image"
                  type="url"
                  value={form.imageUrl}
                  onChange={(event) => set('imageUrl', event.target.value)}
                />
              </FormField>
            </>
          ) : (
            <FormField
              label={t('credits')}
              htmlFor="pf-credits"
              hint={isApi ? t('creditsPerCallHint') : t('creditsPackageHint')}
            >
              <Input
                id="pf-credits"
                type="number"
                min={1}
                step={1}
                required={!isApi}
                value={form.credits}
                onChange={(event) => set('credits', event.target.value)}
              />
            </FormField>
          )}

          {isApi ? (
            <>
              <FormField
                label={t('source')}
                htmlFor="pf-source"
                hint={business.isCompany ? t(`sourceHint.${form.source}`) : t('sourceLocked')}
              >
                <NativeSelect
                  id="pf-source"
                  value={form.source}
                  disabled={Boolean(product) || !business.isCompany}
                  onChange={(event) => set('source', event.target.value as Source)}
                >
                  <option value="A">{t('sourceOption.A')}</option>
                  <option value="B">{t('sourceOption.B')}</option>
                  <option value="C">{t('sourceOption.C')}</option>
                </NativeSelect>
              </FormField>
              <FormField label={t('cacheTtl')} htmlFor="pf-ttl" hint={t('cacheTtlHint')}>
                <Input
                  id="pf-ttl"
                  type="number"
                  min={0}
                  step={1}
                  value={form.cacheTtl}
                  onChange={(event) => set('cacheTtl', event.target.value)}
                />
              </FormField>
              <FormField
                label={t('upstreamUrl')}
                htmlFor="pf-upstream"
                hint={t('upstreamHint')}
                className="sm:col-span-2"
              >
                <Input
                  id="pf-upstream"
                  required
                  value={form.upstreamUrl}
                  onChange={(event) => set('upstreamUrl', event.target.value)}
                />
              </FormField>
              {form.source === 'A' ? null : (
                <FormField label={t('provider')} htmlFor="pf-provider">
                  <NativeSelect
                    id="pf-provider"
                    required
                    disabled={Boolean(product)}
                    value={form.providerName}
                    onChange={(event) => set('providerName', event.target.value)}
                  >
                    <option value="">{t('selectProvider')}</option>
                    {providers.data?.data.map((provider) => (
                      <option key={provider.id} value={provider.name}>
                        {provider.name}
                      </option>
                    ))}
                  </NativeSelect>
                </FormField>
              )}
              {form.source === 'C' ? (
                <FormField label={t('share')} htmlFor="pf-share" hint={t('shareHint')}>
                  <Input
                    id="pf-share"
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    value={form.sharePercent}
                    onChange={(event) => set('sharePercent', event.target.value)}
                  />
                </FormField>
              ) : (
                <FormField label={t('cost')} htmlFor="pf-cost" hint={t(`costHint.${form.source}`)}>
                  <Input
                    id="pf-cost"
                    inputMode="decimal"
                    pattern={AMOUNT_PATTERN}
                    value={form.cost}
                    onChange={(event) => set('cost', event.target.value)}
                  />
                </FormField>
              )}
            </>
          ) : null}

          {product && product.status !== 'hidden' ? (
            <FormField label={t('status')} htmlFor="pf-status">
              <NativeSelect
                id="pf-status"
                value={form.status}
                onChange={(event) =>
                  set('status', event.target.value === 'draft' ? 'draft' : 'active')
                }
              >
                <option value="active">{t('statusOption.active')}</option>
                <option value="draft">{t('statusOption.draft')}</option>
              </NativeSelect>
            </FormField>
          ) : null}
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={pending}>
            {t('cancel')}
          </Button>
          <Button type="submit" form="product-form" disabled={pending}>
            {pending ? t('saving') : t('save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
