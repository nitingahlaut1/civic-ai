import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Clean existing data
  await prisma.notification.deleteMany();
  await prisma.issueTag.deleteMany();
  await prisma.issueVerification.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.follow.deleteMany();
  await prisma.issue.deleteMany();
  await prisma.user.deleteMany();

  // Create users
  const password = await bcrypt.hash("password123", 12);

  const users = await Promise.all([
    prisma.user.create({
      data: {
        name: "Rahul Sharma",
        username: "rahul",
        email: "rahul@example.com",
        password,
      },
    }),
    prisma.user.create({
      data: {
        name: "Priya Patel",
        username: "priya",
        email: "priya@example.com",
        password,
      },
    }),
    prisma.user.create({
      data: {
        name: "Amit Kumar",
        username: "amit",
        email: "amit@example.com",
        password,
      },
    }),
    prisma.user.create({
      data: {
        name: "Sneha Gupta",
        username: "sneha",
        email: "sneha@example.com",
        password,
      },
    }),
    prisma.user.create({
      data: {
        name: "Vikram Singh",
        username: "vikram",
        email: "vikram@example.com",
        password,
      },
    }),
  ]);

  console.log(`✅ Created ${users.length} users`);

  // Create follows
  await Promise.all([
    // Rahul's follows
    prisma.follow.create({ data: { followerId: users[0].id, followingId: users[1].id } }),
    prisma.follow.create({ data: { followerId: users[0].id, followingId: users[2].id } }),
    prisma.follow.create({ data: { followerId: users[0].id, followingId: users[3].id } }),
    // Priya's follows
    prisma.follow.create({ data: { followerId: users[1].id, followingId: users[0].id } }),
    prisma.follow.create({ data: { followerId: users[1].id, followingId: users[2].id } }),
    // Amit's follows
    prisma.follow.create({ data: { followerId: users[2].id, followingId: users[0].id } }),
    // Sneha's follows
    prisma.follow.create({ data: { followerId: users[3].id, followingId: users[0].id } }),
    prisma.follow.create({ data: { followerId: users[3].id, followingId: users[1].id } }),
    // Vikram's follows
    prisma.follow.create({ data: { followerId: users[4].id, followingId: users[0].id } }),
    prisma.follow.create({ data: { followerId: users[4].id, followingId: users[2].id } }),
    prisma.follow.create({ data: { followerId: users[4].id, followingId: users[3].id } }),
  ]);

  console.log(`✅ Created user follow relationships`);

  // Create issues (some resolved, some open)
  const issues = await Promise.all([
    prisma.issue.create({
      data: {
        title: "Massive pothole on MG Road causing accidents",
        description:
          "There is a very large pothole near the MG Road intersection that has been causing multiple accidents over the past 2 weeks. Several two-wheelers have fallen and one car got damaged. The pothole is about 3 feet wide and 1 foot deep. This needs immediate attention from the municipal corporation.",
        category: "ROAD",
        latitude: 28.6139,
        longitude: 77.209,
        address: "MG Road, Connaught Place, New Delhi",
        imageUrl: "https://res.cloudinary.com/dovebam1i/image/upload/v1719660000/civicai/pothole.jpg",
        status: "RESOLVED",
        resolvedImageUrl: "https://res.cloudinary.com/dovebam1i/image/upload/v1719660100/civicai/pothole_fixed.jpg",
        resolvedDescription: "The municipal road repair crew has filled the pothole completely and leveled the asphalt road surface.",
        resolvedAt: new Date(Date.now() - 1000 * 60 * 60 * 24), // 1 day ago
        userId: users[0].id,
      },
    }),
    prisma.issue.create({
      data: {
        title: "Garbage dumping near residential area in Sector 15",
        description:
          "Garbage is being dumped illegally near the park in Sector 15. The smell is unbearable and it is attracting stray dogs and rats. Residents have complained multiple times but no action has been taken. This is a serious health hazard for the community.",
        category: "GARBAGE",
        latitude: 28.5855,
        longitude: 77.3091,
        address: "Sector 15, Noida, Uttar Pradesh",
        imageUrl: "https://res.cloudinary.com/dovebam1i/image/upload/v1719660200/civicai/garbage.jpg",
        status: "RESOLVED",
        resolvedImageUrl: "https://res.cloudinary.com/dovebam1i/image/upload/v1719660300/civicai/garbage_cleared.jpg",
        resolvedDescription: "The community sanitation trucks collected the piled garbage and disinfected the area.",
        resolvedAt: new Date(),
        userId: users[1].id,
      },
    }),
    prisma.issue.create({
      data: {
        title: "No water supply for 3 days in Block C",
        description:
          "Block C, Vasant Kunj has not received water supply for the past 3 days. The tanker that was supposed to come has not arrived. Families with elderly people and young children are severely affected. We urgently need water supply restored.",
        category: "WATER",
        latitude: 28.5196,
        longitude: 77.1536,
        address: "Block C, Vasant Kunj, New Delhi",
        userId: users[2].id,
      },
    }),
    prisma.issue.create({
      data: {
        title: "Street lights not working on NH-44 stretch",
        description:
          "All street lights on the 2km stretch of NH-44 near the toll plaza are not functioning since last week. This stretch has become very dangerous for night travelers. Multiple minor accidents have occurred due to zero visibility.",
        category: "ELECTRICITY",
        latitude: 28.7041,
        longitude: 77.1025,
        address: "NH-44, Near Toll Plaza, Delhi",
        userId: users[3].id,
      },
    }),
    prisma.issue.create({
      data: {
        title: "Unsafe construction site without barriers near school",
        description:
          "There is an ongoing construction site near the government school on Station Road that has no safety barriers or warning signs. School children walk past this site every day and it is extremely dangerous. The construction company needs to be held accountable.",
        category: "SAFETY",
        latitude: 28.6304,
        longitude: 77.2177,
        address: "Station Road, Near Govt School, New Delhi",
        userId: users[4].id,
      },
    }),
    prisma.issue.create({
      data: {
        title: "Broken sewage pipe flooding Rajpur Road",
        description:
          "A major sewage pipe has burst on Rajpur Road, flooding the entire street with dirty water. Shops are unable to open and pedestrians cannot walk through. This has been going on for 5 days with no repair work started yet.",
        category: "WATER",
        latitude: 28.6536,
        longitude: 77.2299,
        address: "Rajpur Road, Civil Lines, New Delhi",
        userId: users[0].id,
      },
    }),
    prisma.issue.create({
      data: {
        title: "Overflowing bins in Lajpat Nagar market",
        description:
          "The garbage bins in Lajpat Nagar Central Market have been overflowing for the past week. Waste is spilling onto the roads and the market area has become unhygienic. Shop owners are losing customers due to the foul smell.",
        category: "GARBAGE",
        latitude: 28.5687,
        longitude: 77.2434,
        address: "Central Market, Lajpat Nagar, New Delhi",
        userId: users[1].id,
      },
    }),
    prisma.issue.create({
      data: {
        title: "Frequent power cuts in Dwarka Sector 7",
        description:
          "Dwarka Sector 7 has been experiencing power cuts 4-5 times daily, each lasting 2-3 hours. Work from home has become impossible and food in refrigerators is getting spoiled. The electricity board has given no timeline for resolution.",
        category: "ELECTRICITY",
        latitude: 28.5818,
        longitude: 77.0676,
        address: "Sector 7, Dwarka, New Delhi",
        userId: users[2].id,
      },
    }),
    prisma.issue.create({
      data: {
        title: "Dangerous stray dog pack near children's park",
        description:
          "A pack of aggressive stray dogs has taken over the children's park in Mayur Vihar Phase 2. Several children and joggers have been chased and one person was bitten last week. Animal control needs to intervene immediately.",
        category: "SAFETY",
        latitude: 28.6083,
        longitude: 77.3097,
        address: "Children's Park, Mayur Vihar Phase 2, New Delhi",
        userId: users[3].id,
      },
    }),
    prisma.issue.create({
      data: {
        title: "Road cave-in near metro station entrance",
        description:
          "A section of the road near the metro station entrance in Saket has caved in, creating a dangerous sinkhole. The area has been cordoned off with just a thin rope. This is a major safety concern and needs to be properly secured and repaired.",
        category: "ROAD",
        latitude: 28.5245,
        longitude: 77.2066,
        address: "Near Metro Station, Saket, New Delhi",
        userId: users[4].id,
      },
    }),
  ]);

  console.log(`✅ Created ${issues.length} issues`);

  // Create comments
  const comments = await Promise.all([
    prisma.comment.create({
      data: {
        text: "I saw this yesterday too. Almost fell off my bike! This is really dangerous.",
        userId: users[1].id,
        issueId: issues[0].id,
      },
    }),
    prisma.comment.create({
      data: {
        text: "I have reported this to the municipal corporation helpline but no response yet.",
        userId: users[2].id,
        issueId: issues[0].id,
      },
    }),
    prisma.comment.create({
      data: {
        text: "The smell is terrible. My children cannot even go out to play.",
        userId: users[3].id,
        issueId: issues[1].id,
      },
    }),
    prisma.comment.create({
      data: {
        text: "We need to file a complaint collectively. More voices will get more attention.",
        userId: users[0].id,
        issueId: issues[1].id,
      },
    }),
    prisma.comment.create({
      data: {
        text: "Same issue in our block too. We have been buying water tankers privately.",
        userId: users[4].id,
        issueId: issues[2].id,
      },
    }),
    prisma.comment.create({
      data: {
        text: "I drive through here every night. It is really scary without lights.",
        userId: users[0].id,
        issueId: issues[3].id,
      },
    }),
    prisma.comment.create({
      data: {
        text: "Absolutely irresponsible! Children walk past this every day.",
        userId: users[1].id,
        issueId: issues[4].id,
      },
    }),
    prisma.comment.create({
      data: {
        text: "The entire street smells terrible. When will this be fixed?",
        userId: users[3].id,
        issueId: issues[5].id,
      },
    }),
  ]);

  console.log(`✅ Created ${comments.length} comments`);

  // Create verifications
  const verifications = await Promise.all([
    prisma.issueVerification.create({
      data: { issueId: issues[0].id, userId: users[1].id, status: "VERIFIED" },
    }),
    prisma.issueVerification.create({
      data: { issueId: issues[0].id, userId: users[2].id, status: "VERIFIED" },
    }),
    prisma.issueVerification.create({
      data: { issueId: issues[0].id, userId: users[3].id, status: "VERIFIED" },
    }),
    prisma.issueVerification.create({
      data: { issueId: issues[1].id, userId: users[0].id, status: "VERIFIED" },
    }),
    prisma.issueVerification.create({
      data: { issueId: issues[1].id, userId: users[3].id, status: "VERIFIED" },
    }),
    prisma.issueVerification.create({
      data: { issueId: issues[2].id, userId: users[4].id, status: "VERIFIED" },
    }),
    prisma.issueVerification.create({
      data: { issueId: issues[2].id, userId: users[0].id, status: "VERIFIED" },
    }),
    prisma.issueVerification.create({
      data: { issueId: issues[3].id, userId: users[0].id, status: "VERIFIED" },
    }),
    prisma.issueVerification.create({
      data: { issueId: issues[4].id, userId: users[1].id, status: "VERIFIED" },
    }),
    prisma.issueVerification.create({
      data: { issueId: issues[4].id, userId: users[2].id, status: "VERIFIED" },
    }),
    prisma.issueVerification.create({
      data: { issueId: issues[5].id, userId: users[3].id, status: "VERIFIED" },
    }),
    prisma.issueVerification.create({
      data: { issueId: issues[6].id, userId: users[4].id, status: "VERIFIED" },
    }),
    prisma.issueVerification.create({
      data: { issueId: issues[7].id, userId: users[0].id, status: "FALSE" },
    }),
  ]);

  console.log(`✅ Created ${verifications.length} verifications`);

  // Create tags
  const tags = await Promise.all([
    prisma.issueTag.create({
      data: { issueId: issues[0].id, userId: users[2].id },
    }),
    prisma.issueTag.create({
      data: { issueId: issues[1].id, userId: users[0].id },
    }),
    prisma.issueTag.create({
      data: { issueId: issues[4].id, userId: users[0].id },
    }),
  ]);

  console.log(`✅ Created ${tags.length} tags`);

  // Create notifications
  await Promise.all([
    prisma.notification.create({
      data: {
        userId: users[2].id,
        message: 'Rahul Sharma tagged you in an issue: "Massive pothole on MG Road"',
        issueId: issues[0].id,
      },
    }),
    prisma.notification.create({
      data: {
        userId: users[0].id,
        message: 'Priya Patel tagged you in an issue: "Garbage dumping near residential area"',
        issueId: issues[1].id,
      },
    }),
    prisma.notification.create({
      data: {
        userId: users[0].id,
        message: 'Priya Patel commented on your issue: "Massive pothole on MG Road"',
        issueId: issues[0].id,
      },
    }),
  ]);

  console.log(`✅ Created notifications`);
  console.log("\n🎉 Seeding completed!");
  console.log("\n📋 Test accounts (all passwords: password123):");
  users.forEach((u) => {
    console.log(`   @${u.username} - ${u.email}`);
  });
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
