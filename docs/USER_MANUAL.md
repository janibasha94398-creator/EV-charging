# ChargeShare — User Manual

## 1. For EV Owners (Customers)
1. **Register / Login**: Open the website, click **Register**, select **EV Owner**, and create an account with your name, email, 10-digit Indian mobile number, and password (min 8 characters).
2. **Add Your Vehicle**: Go to **Dashboard → Profile & EVs** and add your EV type, brand, model, connector, and battery capacity. Saved vehicles auto-fill during booking.
3. **Search Charging Facilities**: Open **Find Charging** from the navbar. Search by keyword, 6-digit PIN code, state, district, city, area, or click **Use GPS**. Use **Filters** to narrow by connector, vehicle type, price per kWh, power (kW), availability, and verified status. Switch between **Grid** and **Map** (shows facilities with provider-supplied coordinates).
4. **Contact Provider**: Click **WhatsApp** or **Call Provider** on any station card or detail page to reach the provider directly with a prefilled message.
5. **Book a Charging Slot**: On a facility's detail page, pick date, start/end time, vehicle, estimated kWh, and payment preference. Review the estimated total (`kWh × ₹/kWh`) and click **Confirm Booking Request**.
6. **Track Sessions, Pay, Review & Complain**: Monitor statuses in **My Bookings**. After charging finishes, review the provider-recorded final units, save your UPI/cash payment reference, rate the facility (1–5 stars), or report any safety/service issue via **Report Issue**.

---

## 2. For Charging Providers (Electricity Sharers)
1. **Register**: Click **Become a Provider** or **Register → Provider**.
2. **Complete Provider Profile**: Enter your display/business name, contact number (for WhatsApp & calls), optional UPI ID, and complete address with PIN code.
3. **Upload Verification Documents**: Under **Profile & Docs**, upload supporting files (equipment invoice/certificate, property permission, electricity bill, ID proof). These remain **private** and visible only to admins.
4. **Add Charging Facilities**: Go to **Add Facility** to register one or more chargers. Complete location, connector types, EV types, power (kW), price per kWh, parking, operating hours, photos, and the mandatory **Equipment & Electrical Safety Declaration**.
5. **Manage Availability**: From **My Facilities**, toggle status between `Available`, `Unavailable`, and `Temporarily Closed`, edit specs, or deactivate listings.
6. **Manage Bookings & Sessions**:
   - Accept & Confirm or Reject pending requests in **Bookings** (overlapping bookings exceeding your bay count are blocked automatically).
   - Click **Start Charging Session** when the EV arrives.
   - Click **Complete & Record kWh** after charging to enter actual consumed units (transparently logged as manual provider entry) and compute the final amount.
   - Track earnings and delivered energy under **Sessions & Earnings**.

---

## 3. For Administrators
1. **Secure Access**: Admin accounts cannot be created through public registration. Use `npm run create-admin` (production) or the dev seed admin account (development only).
2. **Dashboard Analytics**: Monitor live counts of customers, providers, pending verifications, active/verified facilities, bookings, completed revenue, energy recorded, and open complaints.
3. **Verify Providers**: Open **Verify Providers**, inspect private uploaded documents, enter review notes, and click **Approve** (optionally marking their pending facilities verified too), **Reject**, or **Suspend**.
4. **Moderate Facilities & Users**: Disable unsafe/fraudulent listings in **Charging Facilities** and suspend/reactivate suspicious accounts in **User Accounts**.
5. **Handle Complaints**: Open **Complaints**, review customer reports, update status (`in_review`, `resolved`, `dismissed`), and send an official admin response (notifies the customer automatically).
