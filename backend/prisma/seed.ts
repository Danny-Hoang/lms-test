import { PrismaClient, DayOfWeek, Gender } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE
      class_registrations,
      subscriptions,
      students,
      classes,
      parents
    RESTART IDENTITY CASCADE
  `);

  await prisma.$transaction(async (tx) => {
    // 2 Parents
    const parentA = await tx.parent.create({
      data: { name: 'Nguyen Van A', phone: '0901234567', email: 'nguyenvana@test.com' },
    });
    const parentB = await tx.parent.create({
      data: { name: 'Tran Thi B', phone: '0912345678', email: 'tranthib@test.com' },
    });

    console.log('Created parents:', parentA.id, parentB.id);

    // 3 Students
    const studentC = await tx.student.create({
      data: {
        name: 'Nguyen Van C',
        dob: new Date('2015-03-15'),
        gender: Gender.MALE,
        currentGrade: '5',
        parentId: parentA.id,
      },
    });
    const studentD = await tx.student.create({
      data: {
        name: 'Nguyen Thi D',
        dob: new Date('2017-07-20'),
        gender: Gender.FEMALE,
        currentGrade: '3',
        parentId: parentA.id,
      },
    });
    const studentE = await tx.student.create({
      data: {
        name: 'Tran Van E',
        dob: new Date('2016-01-10'),
        gender: Gender.MALE,
        currentGrade: '4',
        parentId: parentB.id,
      },
    });

    console.log('Created students:', studentC.id, studentD.id, studentE.id);

    // 3 Classes
    const classMath = await tx.class.create({
      data: {
        name: 'Math 101',
        subject: 'Math',
        dayOfWeek: DayOfWeek.MONDAY,
        timeSlot: '08:00-09:30',
        teacherName: 'Pham Van F',
        maxStudents: 25,
      },
    });
    const classEnglish = await tx.class.create({
      data: {
        name: 'English A1',
        subject: 'English',
        dayOfWeek: DayOfWeek.WEDNESDAY,
        timeSlot: '14:00-15:30',
        teacherName: 'Le Thi G',
        maxStudents: 20,
      },
    });
    const classScience = await tx.class.create({
      data: {
        name: 'Science Basics',
        subject: 'Science',
        dayOfWeek: DayOfWeek.MONDAY,
        timeSlot: '10:00-11:30',
        teacherName: 'Hoang Van H',
        maxStudents: 30,
      },
    });

    console.log('Created classes:', classMath.id, classEnglish.id, classScience.id);

    // 2 Subscriptions
    const sub1 = await tx.subscription.create({
      data: {
        studentId: studentC.id,
        packageName: 'Basic 10',
        startDate: new Date('2026-03-01'),
        endDate: new Date('2026-06-30'),
        totalSessions: 10,
        usedSessions: 2,
      },
    });
    const sub2 = await tx.subscription.create({
      data: {
        studentId: studentE.id,
        packageName: 'Premium 20',
        startDate: new Date('2026-03-01'),
        endDate: new Date('2026-09-30'),
        totalSessions: 20,
        usedSessions: 0,
      },
    });

    console.log('Created subscriptions:', sub1.id, sub2.id);
  });

  console.log('Seeding complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
