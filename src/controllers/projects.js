import {
    getUpcomingProjects,
    getProjectDetails,
    createProject,
    updateProject,
    addVolunteer,
    removeVolunteer,
    getVolunteerProjects
} from '../models/projects.js';

import { getCategoriesByProjectId } from '../models/categories.js';
import { getAllOrganizations } from '../models/organizations.js';
import { body, validationResult } from 'express-validator';

// Define validation rules for the new project form
const projectValidation = [
    body('title')
        .trim()
        .notEmpty()
        .withMessage('Project title is required')
        .isLength({ min: 3, max: 200 })
        .withMessage('Project title must be between 3 and 200 characters'),

    body('description')
        .trim()
        .notEmpty()
        .withMessage('Project description is required')
        .isLength({ max: 999 })
        .withMessage('Project description must be less than 1000 characters'),

    body('location')
        .trim()
        .notEmpty()
        .withMessage('Project location is required')
        .isLength({ max: 199 })
        .withMessage('Project location must be less than 200 characters'),

    body('date')
        .notEmpty()
        .withMessage('Project date is required')
        .isISO8601()
        .withMessage('Please provide a valid project date'),

    body('organizationId')
        .notEmpty()
        .withMessage('Please select an organization')
        .isInt()
        .withMessage('Please select a valid organization')
];

const NUMBER_OF_UPCOMING_PROJECTS = 5;

// Define the projects page controller
const showProjectsPage = async (req, res) => {
    const projects = await getUpcomingProjects(NUMBER_OF_UPCOMING_PROJECTS);
    const title = 'Upcoming Service Projects';

    res.render('projects', { title, projects });
};

// Define the project details page controller
const showProjectDetailsPage = async (req, res, next) => {
    const projectId = req.params.id;
    const project = await getProjectDetails(projectId);

    if (!project) {
        const err = new Error('Project Not Found');
        err.status = 404;
        return next(err);
    }

    const categories = await getCategoriesByProjectId(projectId);
    const title = project.title;

    const userId = req.session?.user?.user_id;
    let isVolunteer = false;

    if (userId) {
        const volunteerProjects = await getVolunteerProjects(userId);
        isVolunteer = volunteerProjects.some(
            (volunteerProject) =>
                Number(volunteerProject.project_id) === Number(projectId)
        );
    }

    res.render('project', { title, project, categories, isVolunteer });
};

// Display the new project form
const showNewProjectForm = async (req, res) => {
    const organizations = await getAllOrganizations();
    const title = 'Add New Service Project';

    res.render('new-project', { title, organizations });
};

// Display the edit project form
const showEditProjectForm = async (req, res, next) => {
    const projectId = req.params.id;

    const project = await getProjectDetails(projectId);

    if (!project) {
        const err = new Error('Project Not Found');
        err.status = 404;
        return next(err);
    }

    const organizations = await getAllOrganizations();
    const title = 'Edit Service Project';

    res.render('edit-project', {
        title,
        project,
        organizations
    });
};

// Process the new project form submission
const processNewProjectForm = async (req, res) => {
    // Check for validation errors
    const results = validationResult(req);

    if (!results.isEmpty()) {
        results.array().forEach((error) => {
            req.flash('error', error.msg);
        });

        return res.redirect('/new-project');
    }

    // Extract project information from the submitted form
    const { organizationId, title, description, location, date } = req.body;

    try {
        // Insert the new project into the database
        await createProject(
            title,
            description,
            location,
            date,
            organizationId
        );

        // Display success message
        req.flash('success', 'Service project added successfully!');

        // Redirect to the projects page
        return res.redirect('/projects');

    } catch (error) {
        console.error('Error creating new project:', error);

        req.flash('error', 'There was an error creating the service project.');

        return res.redirect('/new-project');
    }
};

// Process the edit project form submission
const processEditProjectForm = async (req, res, next) => {
    const projectId = req.params.id;

    // Check for validation errors
    const results = validationResult(req);

    if (!results.isEmpty()) {
        results.array().forEach((error) => {
            req.flash('error', error.msg);
        });

        return res.redirect(`/edit-project/${projectId}`);
    }

    const {
        title,
        description,
        location,
        date,
        organizationId
    } = req.body;

    try {
        await updateProject(
            projectId,
            title,
            description,
            location,
            date,
            organizationId
        );

        req.flash('success', 'Service project updated successfully!');

        return res.redirect(`/project/${projectId}`);

    } catch (error) {
        console.error('Error updating service project:', error);

        if (error.message === 'Failed to update project') {
            error.status = 404;
            return next(error);
        }

        req.flash('error', 'There was an error updating the service project.');

        return res.redirect(`/edit-project/${projectId}`);
    }
};

const processVolunteer = async (req, res) => {
    const projectId = req.params.id;
    const userId = req.session.user.user_id;

    try {
        await addVolunteer(userId, projectId);
        req.flash('success', 'You are now volunteering for this project.');
    } catch (error) {
        console.error('Error signing up to volunteer:', error);
        req.flash('error', 'Unable to sign up for this project.');
    }

    return res.redirect(`/project/${projectId}`);
};

const processRemoveVolunteer = async (req, res) => {
    const projectId = req.params.id;
    const userId = req.session.user.user_id;

    try {
        await removeVolunteer(userId, projectId);
        req.flash('success', 'You have been removed from this project.');
    } catch (error) {
        console.error('Error removing volunteer signup:', error);
        req.flash('error', 'Unable to remove your signup.');
    }

    const returnToDashboard = req.query.from === 'dashboard';

    return res.redirect(
        returnToDashboard ? '/dashboard' : `/project/${projectId}`
    );
};

// Export the controllers
export {
    showProjectsPage,
    showProjectDetailsPage,
    showNewProjectForm,
    processNewProjectForm,
    showEditProjectForm,
    processEditProjectForm,
    projectValidation,
    processVolunteer,
    processRemoveVolunteer
};