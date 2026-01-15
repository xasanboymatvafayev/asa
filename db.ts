
import { createClient } from '@supabase/supabase-js';
import { User, MenuItem, TableOrder, SaleRecord, OrderItem } from './types';

const SUPABASE_URL = 'https://pcdietnitndtieaodbjq.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBjZGlldG5pdG5kdGllYW9kYmpxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0OTczNzMsImV4cCI6MjA4NDA3MzM3M30.eIiTvXIVSCdk6sQlnvwiuoU9-BS4pE0fJcLGMZnKVuk';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export const database = {
  async getAllData() {
    try {
      const { data: users, error: uErr } = await supabase.from('users').select('*');
      const { data: menu, error: mErr } = await supabase.from('menu').select('*');
      const { data: orders, error: oErr } = await supabase.from('orders').select('*, items:order_items(*)');
      const { data: sales, error: sErr } = await supabase.from('sales').select('*');

      if (uErr || mErr || oErr || sErr) {
        console.warn("Ba'zi jadvallarni o'qishda xatolik bo'ldi (RLS yoki jadval yo'qligi):", { uErr, mErr, oErr, sErr });
      }

      return {
        users: (users || []) as User[],
        menu: (menu || []) as MenuItem[],
        orders: (orders || []).map(o => ({
          tableId: o.table_id,
          waiterId: o.waiter_id,
          status: o.status,
          startTime: o.start_time,
          items: (o.items || []).map((i: any) => ({
            id: i.id,
            menuItemId: i.menu_item_id,
            name: i.name,
            price: i.price,
            qty: i.qty,
            status: i.status,
            timestamp: i.timestamp
          }))
        })) as TableOrder[],
        sales: (sales || []) as SaleRecord[]
      };
    } catch (e) {
      console.error("Database fetch error:", e);
      throw e;
    }
  },

  async addUser(user: Omit<User, 'id'>) {
    return await supabase.from('users').insert([{
      name: user.name,
      username: user.username,
      password: user.password,
      role: user.role,
      stats: user.stats
    }]);
  },

  async updateUser(user: User) {
    return await supabase.from('users').update({
      password: user.password,
      stats: user.stats
    }).eq('id', user.id);
  },

  async deleteUser(id: string) {
    return await supabase.from('users').delete().eq('id', id);
  },

  async createOrUpdateOrder(order: TableOrder) {
    const { data: existing } = await supabase
      .from('orders')
      .select('id')
      .eq('table_id', order.tableId)
      .neq('status', 'paid')
      .limit(1);

    const existingOrder = existing && existing.length > 0 ? existing[0] : null;
    let orderUUID: string;

    if (!existingOrder) {
      const { data: newOrder, error } = await supabase.from('orders').insert([{
        table_id: order.tableId,
        waiter_id: order.waiterId,
        status: order.status,
        start_time: order.startTime
      }]).select().single();
      
      if (error) throw error;
      orderUUID = newOrder.id;
    } else {
      orderUUID = existingOrder.id;
      await supabase.from('orders').update({ status: order.status }).eq('id', orderUUID);
    }

    for (const item of order.items) {
      const { data: existingItems } = await supabase
        .from('order_items')
        .select('id')
        .eq('order_id', orderUUID)
        .eq('menu_item_id', item.menuItemId)
        .eq('status', item.status)
        .limit(1);

      const existingItem = existingItems && existingItems.length > 0 ? existingItems[0] : null;

      if (existingItem) {
        await supabase.from('order_items').update({ qty: item.qty }).eq('id', existingItem.id);
      } else {
        await supabase.from('order_items').insert([{
          order_id: orderUUID,
          menu_item_id: item.menuItemId,
          name: item.name,
          price: item.price,
          qty: item.qty,
          status: item.status,
          timestamp: item.timestamp
        }]);
      }
    }
  },

  async markItemStatus(tableId: number, itemId: string, newStatus: string) {
    return await supabase.from('order_items').update({ status: newStatus }).eq('id', itemId);
  },

  async finalizeOrder(order: TableOrder, sale: SaleRecord) {
    await supabase.from('orders').update({ status: 'paid' }).eq('table_id', order.tableId).neq('status', 'paid');
    return await supabase.from('sales').insert([{
      date: sale.date,
      table_id: sale.tableId,
      total: sale.total,
      items: sale.items,
      waiter_id: sale.waiterId,
      cashier_id: sale.cashierId
    }]);
  }
};
