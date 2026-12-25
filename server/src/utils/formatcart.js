const formatCart = async (cart) => {
  if (!cart || cart.items.length === 0) {
    return {
      items: [],
      itemCount: 0,
      subtotal: 0,
    };
  }
  
  await cart.populate("items.product", "name slug images variants");

  const items = [];
  const staleItemIds = [];
  let itemCount = 0;
  let subtotal = 0;

  for (const item of cart.items) {
    const product = item.product;
    if (!product) {
      staleItemIds.push(item._id);
      continue; // product was deleted from DB
    }

    const variant = product.variants.id(item.variantId);
    if (!variant) {
      staleItemIds.push(item._id);
      continue; // variant was removed from product
    }

    const lineTotal = variant.price * item.quantity;

    items.push({
      _id: item._id,
      productId: product._id,
      slug: product.slug,
      name: product.name,
      image: product.images?.[0] || null,
      variantId: variant._id,
      variantLabel: variant.label,
      price: variant.price,
      stock: variant.stock,
      quantity: item.quantity,
      lineTotal,
    });

    itemCount += item.quantity;
    subtotal += lineTotal;
  }

  // Remove ghost entries after iteration so mutating cart.items never skips items.
  if (staleItemIds.length > 0) {
    for (const staleId of staleItemIds) {
      cart.items.id(staleId)?.deleteOne();
    }
    await cart.save();
  }

  return {
    items,
    itemCount,
    subtotal
  }
};


export default formatCart