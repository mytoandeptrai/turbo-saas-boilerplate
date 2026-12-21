'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@workspace/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@workspace/ui/components/dialog'
import { Field, FieldDescription, FieldError, FieldLabel } from '@workspace/ui/components/field'
import { Input } from '@workspace/ui/components/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@workspace/ui/components/select'
import { Textarea } from '@workspace/ui/components/textarea'
import { useTranslations } from 'next-intl'
import { Controller, useForm, useWatch } from 'react-hook-form'
import * as z from 'zod'

import { useCreateProduct } from '@/features/seller/hooks/use-create-product'
import { useUpdateProduct } from '@/features/seller/hooks/use-update-product'
import { $api } from '@/lib/api'
import { applyFieldErrors } from '@/lib/form-errors'
import { toInputAmount } from '@/lib/format'

import type { Schemas } from '@/lib/api'

type Product = Schemas['ManagedProductDto']

const AMOUNT_PATTERN = /^\d+(\.\d{1,6})?$/
const isAmount = (value: string) => value === '' || AMOUNT_PATTERN.test(value)
const isCount = (value: string, min: number) =>
  value === '' || (/^\d+$/.test(value) && Number(value) >= min)
const isPercent = (value: string) => value === '' || (Number(value) >= 0 && Number(value) <= 100)

const productSchema = z
  .object({
    slug: z
      .string()
      .max(64)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    productType: z.enum(['ecommerce', 'api', 'prepaid_package']),
    name: z.string().trim().min(1).max(120),
    description: z.string().max(2000),
    category: z.string().max(60),
    price: z.string().regex(AMOUNT_PATTERN),
    imageUrl: z.string(),
    stock: z.string(),
    credits: z.string(),
    source: z.enum(['A', 'B', 'C']),
    upstreamUrl: z.string(),
    providerName: z.string(),
    sharePercent: z.string(),
    cost: z.string(),
    cacheTtl: z.string(),
    status: z.enum(['active', 'draft']),
  })
  .superRefine((values, context) => {
    const required = (path: 'stock' | 'credits' | 'upstreamUrl' | 'providerName') => {
      if (values[path].trim() === '') {
        context.addIssue({ code: 'custom', path: [path], message: 'Required' })
      }
    }
    // Only the fields shown for the chosen type are checked: a hidden one cannot block saving
    const valid = (path: keyof typeof values, ok: boolean) => {
      if (!ok) context.addIssue({ code: 'custom', path: [path], message: 'Invalid value' })
    }
    if (values.productType === 'ecommerce') {
      required('stock')
      valid('stock', isCount(values.stock, 0))
      valid('imageUrl', values.imageUrl === '' || z.url().safeParse(values.imageUrl).success)
    } else {
      valid('credits', isCount(values.credits, 1))
    }
    if (values.productType === 'prepaid_package') required('credits')
    if (values.productType === 'api') {
      required('upstreamUrl')
      valid('cacheTtl', isCount(values.cacheTtl, 0))
      if (values.source !== 'A') required('providerName')
      if (values.source === 'C') valid('sharePercent', isPercent(values.sharePercent))
      else valid('cost', isAmount(values.cost))
    }
  })

type FormState = z.infer<typeof productSchema>

const SERVER_FIELDS = [
  'slug',
  'name',
  'description',
  'category',
  'price',
  'imageUrl',
  'stock',
  'credits',
  'upstreamUrl',
  'providerName',
  'cost',
  'cacheTtl',
] as const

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
  const { control, handleSubmit, setError } = useForm<FormState>({
    resolver: zodResolver(productSchema),
    defaultValues: initialState(product),
  })
  const [productType, source] = useWatch({ control, name: ['productType', 'source'] })

  const typeItems = (['ecommerce', 'api', 'prepaid_package'] as const).map((value) => ({
    label: t(`typeOption.${value}`),
    value,
  }))
  const sourceItems = (['A', 'B', 'C'] as const).map((value) => ({
    label: t(`sourceOption.${value}`),
    value,
  }))
  const statusItems = (['active', 'draft'] as const).map((value) => ({
    label: t(`statusOption.${value}`),
    value,
  }))

  const providers = $api.useQuery(
    'get',
    '/api/marketplace/seller/businesses/{businessId}/providers',
    { params: { path: { businessId: business.id } } },
    { enabled: business.isCompany },
  )
  const providerItems = (providers.data?.data ?? []).map((provider) => ({
    label: provider.name,
    value: provider.name,
  }))
  const create = useCreateProduct()
  const update = useUpdateProduct()
  const pending = create.isPending || update.isPending

  const fieldsOf = (state: FormState) => {
    const isApi = state.productType === 'api'
    return {
      name: state.name,
      description: state.description,
      category: optionalText(state.category),
      price: state.price,
      imageUrl: state.productType === 'ecommerce' ? optionalText(state.imageUrl) : undefined,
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
  const isApi = productType === 'api'

  const handlers = {
    onSuccess: onClose,
    onError: (error: unknown) => applyFieldErrors(error, setError, SERVER_FIELDS),
  }

  const submit = (form: FormState) => {
    const sharedFields = fieldsOf(form)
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
          source: productType === 'api' ? source : undefined,
          providerName:
            productType === 'api' && source !== 'A' ? optionalText(form.providerName) : undefined,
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
          onSubmit={handleSubmit(submit)}
          noValidate
        >
          <Controller
            name="productType"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid} className="gap-1.5">
                <FieldLabel htmlFor="pf-type">{t('type')}</FieldLabel>
                <Select
                  items={typeItems}
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={Boolean(product)}
                >
                  <SelectTrigger id="pf-type" className="w-full" aria-invalid={fieldState.invalid}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {typeItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            name="slug"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid} className="gap-1.5">
                <FieldLabel htmlFor="pf-slug">{t('slug')}</FieldLabel>
                <Input
                  {...field}
                  aria-invalid={fieldState.invalid}
                  id="pf-slug"
                  disabled={Boolean(product)}
                  maxLength={64}
                />
                <FieldDescription className="text-xs">{t('slugHint')}</FieldDescription>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            name="name"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid} className="gap-1.5">
                <FieldLabel htmlFor="pf-name">{t('name')}</FieldLabel>
                <Input {...field} aria-invalid={fieldState.invalid} id="pf-name" maxLength={120} />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            name="category"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid} className="gap-1.5">
                <FieldLabel htmlFor="pf-category">{t('category')}</FieldLabel>
                <Input
                  {...field}
                  aria-invalid={fieldState.invalid}
                  id="pf-category"
                  maxLength={60}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            name="description"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid} className="gap-1.5 sm:col-span-2">
                <FieldLabel htmlFor="pf-description">{t('description')}</FieldLabel>
                <Textarea
                  {...field}
                  aria-invalid={fieldState.invalid}
                  id="pf-description"
                  maxLength={2000}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            name="price"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid} className="gap-1.5">
                <FieldLabel htmlFor="pf-price">{isApi ? t('pricePerCall') : t('price')}</FieldLabel>
                <Input
                  {...field}
                  aria-invalid={fieldState.invalid}
                  id="pf-price"
                  inputMode="decimal"
                />
                <FieldDescription className="text-xs">{t('priceHint')}</FieldDescription>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />

          {productType === 'ecommerce' ? (
            <>
              <Controller
                name="stock"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid} className="gap-1.5">
                    <FieldLabel htmlFor="pf-stock">{t('stock')}</FieldLabel>
                    <Input
                      {...field}
                      aria-invalid={fieldState.invalid}
                      id="pf-stock"
                      type="number"
                      min={0}
                      step={1}
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="imageUrl"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid} className="gap-1.5 sm:col-span-2">
                    <FieldLabel htmlFor="pf-image">{t('imageUrl')}</FieldLabel>
                    <Input {...field} aria-invalid={fieldState.invalid} id="pf-image" type="url" />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
            </>
          ) : (
            <Controller
              name="credits"
              control={control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid} className="gap-1.5">
                  <FieldLabel htmlFor="pf-credits">{t('credits')}</FieldLabel>
                  <Input
                    {...field}
                    aria-invalid={fieldState.invalid}
                    id="pf-credits"
                    type="number"
                    min={1}
                    step={1}
                  />
                  <FieldDescription className="text-xs">
                    {isApi ? t('creditsPerCallHint') : t('creditsPackageHint')}
                  </FieldDescription>
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
          )}

          {isApi ? (
            <>
              <Controller
                name="source"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid} className="gap-1.5">
                    <FieldLabel htmlFor="pf-source">{t('source')}</FieldLabel>
                    <Select
                      items={sourceItems}
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={Boolean(product) || !business.isCompany}
                    >
                      <SelectTrigger
                        id="pf-source"
                        className="w-full"
                        aria-invalid={fieldState.invalid}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {sourceItems.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldDescription className="text-xs">
                      {business.isCompany ? t(`sourceHint.${source}`) : t('sourceLocked')}
                    </FieldDescription>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="cacheTtl"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid} className="gap-1.5">
                    <FieldLabel htmlFor="pf-ttl">{t('cacheTtl')}</FieldLabel>
                    <Input
                      {...field}
                      aria-invalid={fieldState.invalid}
                      id="pf-ttl"
                      type="number"
                      min={0}
                      step={1}
                    />
                    <FieldDescription className="text-xs">{t('cacheTtlHint')}</FieldDescription>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="upstreamUrl"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid} className="gap-1.5 sm:col-span-2">
                    <FieldLabel htmlFor="pf-upstream">{t('upstreamUrl')}</FieldLabel>
                    <Input {...field} aria-invalid={fieldState.invalid} id="pf-upstream" />
                    <FieldDescription className="text-xs">{t('upstreamHint')}</FieldDescription>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              {source === 'A' ? null : (
                <Controller
                  name="providerName"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid} className="gap-1.5">
                      <FieldLabel htmlFor="pf-provider">{t('provider')}</FieldLabel>
                      <Select
                        items={providerItems}
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={Boolean(product)}
                      >
                        <SelectTrigger
                          id="pf-provider"
                          className="w-full"
                          aria-invalid={fieldState.invalid}
                        >
                          <SelectValue placeholder={t('selectProvider')} />
                        </SelectTrigger>
                        <SelectContent>
                          {providerItems.map((item) => (
                            <SelectItem key={item.value} value={item.value}>
                              {item.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
              )}
              {source === 'C' ? (
                <Controller
                  name="sharePercent"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid} className="gap-1.5">
                      <FieldLabel htmlFor="pf-share">{t('share')}</FieldLabel>
                      <Input
                        {...field}
                        aria-invalid={fieldState.invalid}
                        id="pf-share"
                        type="number"
                        min={0}
                        max={100}
                        step="0.01"
                      />
                      <FieldDescription className="text-xs">{t('shareHint')}</FieldDescription>
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
              ) : (
                <Controller
                  name="cost"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid} className="gap-1.5">
                      <FieldLabel htmlFor="pf-cost">{t('cost')}</FieldLabel>
                      <Input
                        {...field}
                        aria-invalid={fieldState.invalid}
                        id="pf-cost"
                        inputMode="decimal"
                      />
                      <FieldDescription className="text-xs">
                        {t(`costHint.${source}`)}
                      </FieldDescription>
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
              )}
            </>
          ) : null}

          {product && product.status !== 'hidden' ? (
            <Controller
              name="status"
              control={control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid} className="gap-1.5">
                  <FieldLabel htmlFor="pf-status">{t('status')}</FieldLabel>
                  <Select items={statusItems} value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger
                      id="pf-status"
                      className="w-full"
                      aria-invalid={fieldState.invalid}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {statusItems.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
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
