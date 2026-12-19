import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'
const checkout = readFileSync(new URL('../src/views/shop/Checkout.vue', import.meta.url), 'utf8')
const compile = (source, result, deps = {}) => new Function(...Object.keys(deps), `${ts.transpile(source, { target: ts.ScriptTarget.ES2022 })}; return ${result}`)(...Object.values(deps))
const pricing = readFileSync(new URL('../src/utils/bundlePricing.ts', import.meta.url), 'utf8').replaceAll('export ', '')
const compute = compile(pricing, 'computeDiscountedPrice')
const fresh = compile(pricing, 'loadFreshBundleQuote')
for (const [name, base, pct, flat] of [
 ['old global',9.90,7.92,7.90],['new global',12.99,10.39,10.99],['old merchant 9.99',9.99,7.99,7.99],
 ['old merchant 9.90',9.90,7.92,7.90],['old merchant 12.99',12.99,10.39,10.99],['new merchant',6.99,5.59,4.99],
]) test(`${name}: no coupon, 20% off and $2 off`,()=>{
 assert.equal(compute(base).finalPrice,base)
 assert.equal(compute(base,{type:'percentage',value:20}).finalPrice,pct)
 assert.equal(compute(base,{type:'flat',value:200}).finalPrice,flat)
})
test('flat 10 minor units means $0.10',()=>assert.equal(compute(12.99,{type:'flat',value:10}).finalPrice,12.89))
test('flat_per_seat for one Bundle',()=>assert.equal(compute(6.99,{type:'flat_per_seat',value:200}).finalPrice,4.99))
test('zero floor and invalid percentages',()=>{
 assert.equal(compute(6.99,{type:'flat',value:2000}).finalPrice,0)
 assert.equal(compute(12.99,{type:'percentage',value:100}).finalPrice,0)
 for(const value of [-1,101,NaN]) assert.equal(compute(12.99,{type:'percentage',value}).finalPrice,12.99)
})
test('same price ID with changed base must discard cached discount',()=>{
 const body=checkout.slice(checkout.indexOf('const discountInfo ='),checkout.indexOf('const currencyCode ='))
 const info=compile(body,'discountInfo.value',{
 isBundle:{value:true},computed:fn=>({get value(){return fn()}}),getPriceIdForCheckout:{value:'pri_same'}, product:{value:{price:12.99}},
 store:{discountsByPriceId:{pri_same:{valid:true,originalPrice:9.9,finalPrice:7.92,currency:'USD'}}},
 })
 assert.equal(info,null)
})
test('new checkout sends price ID and coupon, no client amount or old transaction ID',()=>{
 const body=checkout.slice(checkout.indexOf('const checkoutOptions:'),checkout.indexOf('if (email.value) {',checkout.indexOf('const checkoutOptions:')))
 const result=compile(body,'checkoutOptions',{
 product:{value:{price:9.90,paddlePriceId:'pri_same',bundleId:107642}}, userSelectedQuantity:{value:1},
 discountInfo:{value:{valid:true,discountCode:'LOCAL20'}},store:{discountCode:'LOCAL20'},confirmation:{status:'verified'},
 isBundleTokenFlow:{value:true},request:{value:{}},isBundle:{value:true},email:{value:'local@example.test'},
 PurchaseOrigin:{PROMOTION:'promotion',STORE:'store',CODE:'shop_code'},
 })
 assert.deepEqual(result.items,[{priceId:'pri_same',quantity:1}]);assert.equal(result.discountCode,'LOCAL20')
 assert.equal(result.transactionId,undefined);assert.equal(result.items[0].amount,undefined)
})

test('persisted old Bundle is refreshed and discount recalculated at new price', async () => {
 const quote=await fresh(107642,'LOCAL20',async()=>({bundleId:107642,price:12.99,paddlePriceId:'pri_same',isActive:1}),async request=>{
  assert.deepEqual(request,{priceId:'pri_same',discountCode:'LOCAL20'});return {valid:true,discount:{type:'percentage',value:20}}
 })
 assert.equal(quote.bundle.price,12.99);assert.equal(quote.discount.originalPrice,12.99);assert.equal(quote.discount.finalPrice,10.39)
})
test('expired coupon returns new undiscounted price',async()=>{
 const quote=await fresh(107642,'EXPIRED',async()=>({bundleId:107642,price:12.99,paddlePriceId:'pri_same',isActive:1}),async()=>({valid:false}))
 assert.equal(quote.discount.valid,false);assert.equal(quote.discount.finalPrice,12.99)
})
test('failed refresh and inactive Bundle cannot proceed using old price',async()=>{
 await assert.rejects(fresh(107642,'',async()=>{throw Error('offline')},async()=>({valid:true})))
 await assert.rejects(fresh(107642,'',async()=>({bundleId:107642,price:12.99,paddlePriceId:'pri_same',isActive:0}),async()=>({valid:true})))
})
test('checkout awaits fresh quote before loading and opening payment',()=>{
 assert.ok(checkout.indexOf('await refreshBundleQuote()')<checkout.indexOf('await loadPaddle()',checkout.indexOf('const handlePayment')))
 assert.match(checkout,/window.addEventListener\('focus', refreshVisibleQuote\)/)
 assert.match(checkout,/setInterval\(refreshVisibleQuote, 60000\)/)
})
