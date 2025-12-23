## Servisler

- **API Gateway** (Port 3000): Tüm istekleri yönlendiren ana gateway
- **User Service** (Port 3001): Kullanıcı yönetimi servisi
- **Product Service** (Port 3002): Ürün yönetimi servisi

## Kurulum

```bash
npm install

npx prisma generate

# Default: postgresql://postgres:postgres@localhost:5432/microservice_db

npx prisma migrate dev --name init

npm run dev:all

npm run dev:gateway
npm run dev:user
npm run dev:product
```

## API Endpoints

### User Service (via Gateway)
- `POST /api/users/register` - Yeni kullanıcı kaydı
- `POST /api/users/login` - Kullanıcı girişi
- `GET /api/users/profile` - Kullanıcı profili (Auth gerekli)
- `GET /api/users` - Tüm kullanıcılar (Auth gerekli)

### Product Service (via Gateway)
- `GET /api/products` - Tüm ürünler
- `GET /api/products/:id` - Ürün detayı
- `POST /api/products` - Yeni ürün (Auth gerekli)
- `PUT /api/products/:id` - Ürün güncelle (Auth gerekli)
- `DELETE /api/products/:id` - Ürün sil (Auth gerekli)
