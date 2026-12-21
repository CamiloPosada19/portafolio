import { getCollection } from 'astro:content';

const order = ['cognizant', 'signaturit', 'qaracter', 'inetum', 'gfi'];

export async function getExperience() {
  const jobs = await getCollection('experience');
  return jobs.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}
