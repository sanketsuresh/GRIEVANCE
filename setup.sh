#!/bin/bash
set -e

echo "🚀 Setting up Grievance Redressal Portal..."
echo ""

echo "👤 Seeding demo admin and complaints..."
npm run seed

echo ""
echo "🎉 Setup complete!"
echo ""
echo "📋 Next steps:"
echo "1. Start the development server: npm run dev"
echo "2. Open http://localhost:3000 in your browser"
echo "3. Demo admin login: admin@grievancego.in / Admin@123"
echo ""
echo "🔗 Useful URLs:"
echo "   - Homepage: http://localhost:3000"
echo "   - File Complaint: http://localhost:3000/complaint"
echo "   - Admin Login: http://localhost:3000/admin"
echo "   - Admin Dashboard: http://localhost:3000/admin/dashboard"
echo ""
echo "📚 For more information, see README.md"



