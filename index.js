const {
  Client, GatewayIntentBits, Collection, Partials,
  ActionRowBuilder, ButtonBuilder, ButtonStyle,
  ModalBuilder, TextInputBuilder, TextInputStyle
} = require('discord.js');
const fs = require('fs');
require('dotenv').config();
const { createEmbed } = require('./utils/embed');
const ticketEmbeds = require('./config/ticketEmbeds');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Message, Partials.Reaction, Partials.Channel]
});

// === Chargement des commandes === //
client.commands = new Collection();
const commandFiles = fs.readdirSync('./commands').filter(f => f.endsWith('.js'));
for (const file of commandFiles) {
  const command = require(`./commands/${file}`);
  client.commands.set(command.data.name, command);
}

// === Utilitaires === //
const STAFF_ROLES = process.env.TICKET_STAFF_ROLES?.split(',').map(r => r.trim()).filter(Boolean) || [];

async function resolveMember(interaction) {
  try {
    if (interaction.member && interaction.member.roles && interaction.member.roles.cache)
      return interaction.member;
    return await interaction.guild.members.fetch(interaction.user.id);
  } catch (e) {
    console.error('Erreur fetch member:', e);
    return null;
  }
}

function isStaffByMember(member) {
  if (!member) return false;
  return member.roles.cache.some(r => STAFF_ROLES.includes(r.id));
}

async function sendConfiguredEmbed(interaction, type, extra = {}) {
  const data = ticketEmbeds[type];
  if (!data) return;
  const base = data.embed.data || {};
  let description = base.description || '';
  description = description
    .replaceAll('{USER_ID}', interaction.user.id)
    .replaceAll('{ADDED_USER_ID}', extra.addedUserId || '')
    .replaceAll('{COUNTDOWN}', extra.countdown != null ? String(extra.countdown) : '');
  if (extra.overrideDescription) description = extra.overrideDescription;

  const built = createEmbed({ ...base, description });
  const ephemeral = (typeof extra.ephemeral === 'boolean') ? extra.ephemeral : !!data.ephemeral;

  if (interaction.replied || interaction.deferred)
    return interaction.followUp({ embeds: [built], ephemeral }).catch(() => {});
  else
    return interaction.reply({ embeds: [built], ephemeral }).catch(() => {});
}

// === Gestion des interactions === //
client.on('interactionCreate', async interaction => {
  // --- Commandes Slash --- //
  if (interaction.isChatInputCommand()) {
    const command = client.commands.get(interaction.commandName);
    if (!command) return;
    try {
      await command.execute(interaction);
    } catch (err) {
      console.error(err);
      return interaction.reply({ content: '❌ Une erreur est survenue.', ephemeral: true }).catch(() => {});
    }
  }

  // --- Création du ticket --- //
  if (interaction.isStringSelectMenu() && interaction.customId === 'ticket_select') {
    await interaction.deferReply({ ephemeral: true }).catch(() => {});
    const user = interaction.user;
    const guild = interaction.guild;
    const value = interaction.values[0];

    const categoryMap = {
      command: process.env.CT_COMMAND_ID,
      support: process.env.CT_SUPPORT_ID,
      technical: process.env.CT_PBTECHNICAL_ID,
      other: process.env.CT_OTHER_ID
    };
    const categoryId = categoryMap[value];
    if (!categoryId)
      return interaction.editReply({ content: '❌ Catégorie invalide.' }).catch(() => {});

    const existing = guild.channels.cache.find(c => c.topic === user.id);
    if (existing)
      return interaction.editReply({ content: `❌ Tu as déjà un ticket ouvert : ${existing}` }).catch(() => {});

    const channel = await guild.channels.create({
      name: `ticket-${user.username}`.toLowerCase().replace(/[^a-z0-9-]/g, ''),
      type: 0,
      parent: categoryId,
      topic: user.id,
      permissionOverwrites: [
        { id: guild.id, deny: ['ViewChannel'] },
        { id: user.id, allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory', 'AttachFiles'] },
        { id: guild.members.me.id, allow: ['ViewChannel', 'SendMessages', 'ManageChannels'] }
      ]
    });

    const buttons = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('close_ticket').setLabel('Fermer').setEmoji('🔒').setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId('add_user').setLabel('Ajouter').setEmoji('👤').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('rename_ticket').setLabel('Renommer').setEmoji('✏️').setStyle(ButtonStyle.Secondary)
    );

    const data = ticketEmbeds.created;
    if (data && data.embed) {
      const base = data.embed.data || {};
      const desc = (base.description || '')
        .replaceAll('{USER_ID}', user.id)
        .replaceAll('{CATEGORY}', value.toUpperCase());
      const built = createEmbed({ ...base, description: desc });
      await channel.send({ content: `<@${user.id}>`, embeds: [built], components: [buttons] }).catch(console.error);
    }

    return interaction.editReply({ content: `✅ Ton ticket a été créé ici : ${channel}` }).catch(() => {});
  }

  // === Boutons === //
  if (interaction.isButton()) {
    const { customId } = interaction;
    const channel = interaction.channel;
    const guild = interaction.guild;
    const member = await resolveMember(interaction);
    if (!channel || !guild) return;

    // --- Ajouter un membre --- //
    if (customId === 'add_user') {
      if (!isStaffByMember(member))
        return sendConfiguredEmbed(interaction, 'noPermission', { overrideDescription: '🚫 Tu n’as pas la permission d’ajouter un membre.', ephemeral: true });

      const modal = new ModalBuilder()
        .setCustomId('modal_add_user')
        .setTitle('👤 Ajouter un membre au ticket');
      const input = new TextInputBuilder()
        .setCustomId('user_id_input')
        .setLabel('Mention ou ID du membre à ajouter')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('@utilisateur ou ID Discord')
        .setRequired(true);
      modal.addComponents(new ActionRowBuilder().addComponents(input));
      return interaction.showModal(modal);
    }

    // --- Renommer le ticket --- //
    if (customId === 'rename_ticket') {
      if (!isStaffByMember(member))
        return sendConfiguredEmbed(interaction, 'noPermission', { overrideDescription: '🚫 Tu n’as pas la permission de renommer ce ticket.', ephemeral: true });

      const modal = new ModalBuilder()
        .setCustomId('modal_rename_ticket')
        .setTitle('✏️ Renommer le ticket');
      const input = new TextInputBuilder()
        .setCustomId('new_name')
        .setLabel('Nouveau nom du ticket')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('ex: commande-test')
        .setRequired(true);
      modal.addComponents(new ActionRowBuilder().addComponents(input));
      return interaction.showModal(modal);
    }

    // --- Fermer --- //
    if (customId === 'close_ticket') {
      await interaction.deferReply({ ephemeral: true }).catch(() => {});
      const user = await resolveMember(interaction);

      const closeButtons = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('delete_ticket').setLabel('Supprimer').setEmoji('🗑️').setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId('reopen_ticket').setLabel('Réouvrir').setEmoji('🔓').setStyle(ButtonStyle.Success)
      );

      const closedEmbed = createEmbed({
        title: '🔒 Ticket fermé',
        description: `Le ticket a été fermé par <@${user.id}>.`,
        color: 0xff0000
      });

      await channel.send({ embeds: [closedEmbed], components: [closeButtons] }).catch(() => {});
      await channel.permissionOverwrites.edit(user.id, { SendMessages: false }).catch(() => {});
    }

    // --- Réouvrir --- //
    if (customId === 'reopen_ticket') {
      await interaction.deferReply({ ephemeral: true }).catch(() => {});
      const member = await resolveMember(interaction);

      if (!isStaffByMember(member)) {
        return interaction.editReply({
          content: '🚫 Seul un membre du staff peut rouvrir ce ticket.',
          ephemeral: true
        }).catch(() => {});
      }

      const reopenButtons = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('close_ticket').setLabel('Fermer').setEmoji('🔒').setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId('add_user').setLabel('Ajouter').setEmoji('👤').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('rename_ticket').setLabel('Renommer').setEmoji('✏️').setStyle(ButtonStyle.Secondary)
      );

      await channel.permissionOverwrites.edit(channel.topic, { SendMessages: true }).catch(() => {});

      const reopenEmbed = createEmbed({
        title: '🔓 Ticket réouvert',
        description: `Le ticket a été réouvert par <@${member.id}>.`,
        color: 0x00ff00
      });

      await channel.send({ embeds: [reopenEmbed], components: [reopenButtons] }).catch(() => {});
      await interaction.editReply({ content: '✅ Ticket réouvert avec succès.' }).catch(() => {});
    }

    // --- Supprimer --- //
    if (customId === 'delete_ticket') {
      await interaction.deferReply({ ephemeral: true }).catch(() => {});
      const member = await resolveMember(interaction);

      if (!isStaffByMember(member)) {
        return interaction.editReply({
          content: '🚫 Seul un membre du staff peut supprimer ce ticket.',
          ephemeral: true
        }).catch(() => {});
      }

      let countdown = 5;
      const deleteEmbed = createEmbed({
        title: '🗑️ Suppression du ticket',
        description: `Ce ticket sera supprimé dans **${countdown} secondes**...`,
        color: 0xff5555
      });

      const msg = await channel.send({ embeds: [deleteEmbed] });

      const timer = setInterval(async () => {
        countdown--;
        if (countdown > 0) {
          const updatedEmbed = createEmbed({
            title: '🗑️ Suppression du ticket',
            description: `Ce ticket sera supprimé dans **${countdown} secondes**...`,
            color: 0xff5555
          });
          await msg.edit({ embeds: [updatedEmbed] }).catch(() => {});
        } else {
          clearInterval(timer);
          const finalEmbed = createEmbed({
            title: '✅ Ticket supprimé',
            description: 'Le ticket va être supprimé maintenant.',
            color: 0x00ff00
          });
          await msg.edit({ embeds: [finalEmbed] }).catch(() => {});
          setTimeout(() => channel.delete().catch(() => {}), 1000);
        }
      }, 1000);
    }
  }

  // === Modals === //
  if (interaction.isModalSubmit()) {
    const { customId } = interaction;
    const channel = interaction.channel;
    const member = await resolveMember(interaction);

    // Ajouter un membre
    if (customId === 'modal_add_user') {
      if (!isStaffByMember(member)) {
        return interaction.reply({
          content: '🚫 Tu n’as pas la permission d’ajouter un membre à ce ticket.',
          ephemeral: true
        }).catch(() => {});
      }

      const input = interaction.fields.getTextInputValue('user_id_input').trim();
      const match = input.match(/^<@!?(\d+)>$/);
      const userId = match ? match[1] : input;

      try {
        const userToAdd = await interaction.guild.members.fetch(userId);
        await channel.permissionOverwrites.edit(userToAdd.id, {
          ViewChannel: true,
          SendMessages: true,
          ReadMessageHistory: true
        });

        const addedEmbed = createEmbed({
          title: '👤 Membre ajouté',
          description: `<@${userToAdd.id}> a été ajouté au ticket par <@${member.id}>.`,
          color: 0x00ff99
        });

        await channel.send({ embeds: [addedEmbed] }).catch(() => {});
        return interaction.reply({ content: `✅ <@${userToAdd.id}> ajouté au ticket.`, ephemeral: true }).catch(() => {});
      } catch (err) {
        console.error(err);
        return interaction.reply({
          content: '❌ Impossible de trouver ou d’ajouter ce membre.',
          ephemeral: true
        }).catch(() => {});
      }
    }

    // Renommer un ticket
    if (customId === 'modal_rename_ticket') {
      if (!isStaffByMember(member)) {
        return interaction.reply({
          content: '🚫 Tu n’as pas la permission de renommer ce ticket.',
          ephemeral: true
        }).catch(() => {});
      }

      const newName = interaction.fields.getTextInputValue('new_name').trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
      if (!newName)
        return interaction.reply({ content: '❌ Nom invalide.', ephemeral: true }).catch(() => {});

      try {
        await channel.setName(newName);
        const renamedEmbed = createEmbed({
          title: '✏️ Ticket renommé',
          description: `Le ticket a été renommé en **${newName}** par <@${member.id}>.`,
          color: 0x00bfff
        });

        await channel.send({ embeds: [renamedEmbed] }).catch(() => {});
        return interaction.reply({ content: `✅ Ticket renommé en **${newName}**.`, ephemeral: true }).catch(() => {});
      } catch (err) {
        console.error(err);
        return interaction.reply({
          content: '❌ Erreur lors du renommage du ticket.',
          ephemeral: true
        }).catch(() => {});
      }
    }
  }
});


// === Gestion des rôles via réactions (/rules) === //
const roleReactions = {
  '✅': '1432033534838833293',
  '<:vibesohp:1432037122528903299>': '',
  '🇫🇷': '1432034282049769615',
  '🇬🇧': '1432034330141790229',
  '🆕': '1432034030815154327',
  '🔄': '1432034092257644575',
  '🎉': '1432034146364162159',
  '🧰': '1432034194548326463'
};

function getEmojiKey(emoji) {
  return emoji.id ? `<:${emoji.name}:${emoji.id}>` : emoji.name;
}

client.on('messageReactionAdd', async (reaction, user) => {
  if (user.bot) return;
  if (reaction.partial) await reaction.fetch().catch(() => {});
  if (!reaction.message.guild) return;

  const emojiKey = getEmojiKey(reaction.emoji);
  const roleId = roleReactions[emojiKey];
  if (!roleId) return;

  const member = await reaction.message.guild.members.fetch(user.id).catch(() => null);
  if (!member) return;

  try {
    await member.roles.add(roleId);
    console.log(`✅ ${member.user.tag} a reçu le rôle ${roleId}`);
  } catch (err) {
    console.error(`Erreur ajout rôle (${emojiKey}): ${err.message}`);
  }
});

client.on('messageReactionRemove', async (reaction, user) => {
  if (user.bot) return;
  if (reaction.partial) await reaction.fetch().catch(() => {});
  if (!reaction.message.guild) return;

  const emojiKey = getEmojiKey(reaction.emoji);
  const roleId = roleReactions[emojiKey];
  if (!roleId) return;

  const member = await reaction.message.guild.members.fetch(user.id).catch(() => null);
  if (!member) return;

  try {
    await member.roles.remove(roleId);
    console.log(`❎ ${member.user.tag} a perdu le rôle ${roleId}`);
  } catch (err) {
    console.error(`Erreur retrait rôle (${emojiKey}): ${err.message}`);
  }
});


// === READY === //
client.once('clientReady', () => {
  console.log(`\x1b[32m✅ Connecté en tant que \x1b[34m${client.user.tag}\x1b[0m`);
  console.log('Staff roles:', STAFF_ROLES);
});

client.login(process.env.TOKEN);
