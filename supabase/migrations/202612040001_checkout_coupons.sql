create or replace function public.validate_coupon(p_code text, p_subtotal numeric)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_coupon public.coupons%rowtype;
  v_customer uuid;
  v_discount numeric(12,2);
begin
  if p_code is null or length(trim(p_code)) < 3 or p_subtotal is null or p_subtotal < 0 then
    return jsonb_build_object('valid', false, 'message', 'أدخل كود خصم صحيحًا.');
  end if;

  select * into v_coupon from public.coupons where code = upper(trim(p_code));
  if not found or not v_coupon.is_active then
    return jsonb_build_object('valid', false, 'message', 'كود الخصم غير صالح أو غير مفعل.');
  end if;
  if v_coupon.starts_at is not null and v_coupon.starts_at > now() then
    return jsonb_build_object('valid', false, 'message', 'لم يبدأ سريان كود الخصم بعد.');
  end if;
  if v_coupon.expires_at is not null and v_coupon.expires_at <= now() then
    return jsonb_build_object('valid', false, 'message', 'انتهت صلاحية كود الخصم.');
  end if;
  if p_subtotal < v_coupon.minimum_order then
    return jsonb_build_object('valid', false, 'message', 'قيمة المنتجات أقل من الحد الأدنى للكود.');
  end if;
  if v_coupon.usage_limit is not null and v_coupon.usage_count >= v_coupon.usage_limit then
    return jsonb_build_object('valid', false, 'message', 'اكتمل عدد مرات استخدام كود الخصم.');
  end if;

  if auth.uid() is not null then
    select id into v_customer from public.customers where user_id = auth.uid();
    if v_customer is not null and (
      select count(*) from public.coupon_usages where coupon_id = v_coupon.id and customer_id = v_customer
    ) >= v_coupon.per_customer_limit then
      return jsonb_build_object('valid', false, 'message', 'سبق لك استخدام هذا الكود بالحد المسموح.');
    end if;
  end if;

  v_discount := case when v_coupon.discount_type = 'percent'
    then p_subtotal * v_coupon.discount_value / 100
    else v_coupon.discount_value
  end;
  if v_coupon.maximum_discount is not null then
    v_discount := least(v_discount, v_coupon.maximum_discount);
  end if;
  v_discount := round(least(v_discount, p_subtotal), 2);

  return jsonb_build_object('valid', true, 'code', v_coupon.code, 'discount', v_discount, 'message', 'تم تطبيق كود الخصم.');
end;
$$;

revoke all on function public.validate_coupon(text,numeric) from public;
grant execute on function public.validate_coupon(text,numeric) to anon, authenticated;

create or replace function public.create_order(
  p_idempotency_key text,
  p_name text,
  p_email text,
  p_phone text,
  p_address jsonb,
  p_zone uuid,
  p_payment_method text,
  p_items jsonb,
  p_coupon_code text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item jsonb;
  v_product public.products%rowtype;
  v_coupon public.coupons%rowtype;
  v_qty int;
  v_subtotal numeric(12,2) := 0;
  v_shipping numeric(10,2) := 0;
  v_free_min numeric(12,2);
  v_discount numeric(12,2) := 0;
  v_total numeric(12,2);
  v_customer uuid;
begin
  if p_idempotency_key is null or length(p_idempotency_key) < 12 then raise exception 'مفتاح الطلب غير صالح'; end if;
  if length(trim(p_name)) < 2 or p_phone !~ '^\+?[0-9]{8,16}$' then raise exception 'بيانات العميل غير صالحة'; end if;
  if p_zone is null then raise exception 'اختر منطقة الشحن'; end if;

  perform pg_advisory_xact_lock(hashtextextended(p_idempotency_key, 0));
  select * into v_order from public.orders where idempotency_key = p_idempotency_key;
  if found then
    return jsonb_build_object('id',v_order.id,'order_number',v_order.order_number,'total',v_order.total,'discount',v_order.discount,'shipping_fee',v_order.shipping_fee,'proof_token',v_order.guest_access_token,'reused',true);
  end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'السلة فارغة'; end if;
  if p_payment_method not in ('cash_on_delivery','vodafone_cash','instapay') or not exists(select 1 from public.payment_methods where code=p_payment_method and is_active) then raise exception 'وسيلة الدفع غير متاحة'; end if;
  if auth.uid() is not null then
    select id into v_customer from public.customers where user_id=auth.uid();
    if v_customer is null then
      insert into public.customers(user_id,full_name,email,phone) values(auth.uid(),p_name,p_email,p_phone) returning id into v_customer;
    end if;
  end if;

  select fee,free_shipping_minimum into v_shipping,v_free_min from public.shipping_zones where id=p_zone and is_active;
  if not found then raise exception 'منطقة الشحن غير متاحة'; end if;

  for v_item in
    select jsonb_build_object('product_id',e.value->>'product_id','quantity',sum((e.value->>'quantity')::int))
    from jsonb_array_elements(p_items) as e(value)
    group by e.value->>'product_id' order by e.value->>'product_id'
  loop
    v_qty := (v_item->>'quantity')::int;
    if v_qty < 1 or v_qty > 99 then raise exception 'الكمية غير صالحة'; end if;
    select * into v_product from public.products where id=(v_item->>'product_id')::uuid and status='active' for update;
    if not found then raise exception 'أحد المنتجات غير متاح'; end if;
    if v_product.stock_quantity < v_qty then raise exception 'المخزون لا يكفي للمنتج: %',v_product.name; end if;
    v_subtotal := v_subtotal + v_product.price * v_qty;
  end loop;

  if nullif(upper(trim(coalesce(p_coupon_code,''))), '') is not null then
    select * into v_coupon from public.coupons where code=upper(trim(p_coupon_code)) for update;
    if not found or not v_coupon.is_active then raise exception 'كود الخصم غير صالح أو غير مفعل'; end if;
    if v_coupon.starts_at is not null and v_coupon.starts_at > now() then raise exception 'لم يبدأ سريان كود الخصم بعد'; end if;
    if v_coupon.expires_at is not null and v_coupon.expires_at <= now() then raise exception 'انتهت صلاحية كود الخصم'; end if;
    if v_subtotal < v_coupon.minimum_order then raise exception 'قيمة المنتجات أقل من الحد الأدنى للكود'; end if;
    if v_coupon.usage_limit is not null and v_coupon.usage_count >= v_coupon.usage_limit then raise exception 'اكتمل عدد مرات استخدام كود الخصم'; end if;
    if v_customer is not null and (
      select count(*) from public.coupon_usages where coupon_id=v_coupon.id and customer_id=v_customer
    ) >= v_coupon.per_customer_limit then raise exception 'سبق لك استخدام هذا الكود بالحد المسموح'; end if;

    v_discount := case when v_coupon.discount_type='percent'
      then v_subtotal * v_coupon.discount_value / 100
      else v_coupon.discount_value
    end;
    if v_coupon.maximum_discount is not null then v_discount := least(v_discount,v_coupon.maximum_discount); end if;
    v_discount := round(least(v_discount,v_subtotal),2);
  end if;

  if v_free_min is not null and v_subtotal >= v_free_min then v_shipping := 0; end if;
  v_total := greatest(v_subtotal - v_discount, 0) + v_shipping;

  insert into public.orders(idempotency_key,customer_id,customer_name,email,phone,shipping_address,shipping_zone_id,subtotal,shipping_fee,discount,total,payment_method,payment_status)
  values(p_idempotency_key,v_customer,trim(p_name),p_email,p_phone,p_address,p_zone,v_subtotal,v_shipping,v_discount,v_total,p_payment_method,case when p_payment_method='cash_on_delivery' then 'unpaid' else 'awaiting_transfer' end)
  returning * into v_order;

  if v_coupon.id is not null then
    update public.coupons set usage_count=usage_count+1 where id=v_coupon.id;
    insert into public.coupon_usages(coupon_id,order_id,customer_id) values(v_coupon.id,v_order.id,v_customer);
  end if;

  for v_item in
    select jsonb_build_object('product_id',e.value->>'product_id','quantity',sum((e.value->>'quantity')::int))
    from jsonb_array_elements(p_items) as e(value)
    group by e.value->>'product_id' order by e.value->>'product_id'
  loop
    v_qty := (v_item->>'quantity')::int;
    select * into v_product from public.products where id=(v_item->>'product_id')::uuid for update;
    if v_product.stock_quantity < v_qty then raise exception 'المخزون لا يكفي للمنتج: %',v_product.name; end if;
    insert into public.order_items(order_id,product_id,product_name,product_sku,product_image,unit_price,quantity,line_total)
    values(v_order.id,v_product.id,v_product.name,v_product.sku,v_product.primary_image,v_product.price,v_qty,v_product.price*v_qty);
    update public.products set stock_quantity=stock_quantity-v_qty,updated_at=now() where id=v_product.id;
    insert into public.inventory_movements(product_id,quantity_change,reason,reference) values(v_product.id,-v_qty,'order',v_order.order_number);
  end loop;

  insert into public.order_status_history(order_id,new_status,note) values(v_order.id,'new','تم إنشاء الطلب');
  insert into public.payment_transactions(order_id,method,amount,status) values(v_order.id,p_payment_method,v_order.total,case when p_payment_method='cash_on_delivery' then 'unpaid' else 'awaiting_transfer' end);
  return jsonb_build_object('id',v_order.id,'order_number',v_order.order_number,'total',v_order.total,'discount',v_order.discount,'shipping_fee',v_order.shipping_fee,'proof_token',v_order.guest_access_token,'reused',false);
end;
$$;

revoke all on function public.create_order(text,text,text,text,jsonb,uuid,text,jsonb,text) from public;
grant execute on function public.create_order(text,text,text,text,jsonb,uuid,text,jsonb,text) to anon,authenticated;
